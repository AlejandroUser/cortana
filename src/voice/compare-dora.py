"""Comparador aislado de Dora. No servidor, micrófono, reproducción o descargas."""
import argparse
import hashlib
import importlib.metadata
import json
from pathlib import Path
import random
import re
import sys
import time
import wave

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT/'.local/voz-saludo'
AREA = ROOT/'docs/areas/04-voz-android'
SPLIT = r'(?<!\bp\. m\.)(?<!\ba\. m\.)(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÜÑ¿¡])'
PROFILES = {'control':(.42,1.2,.65), 'breve':(.25,.65,.65), 'serena':(.60,1.4,.90)}
TEXTS = [
('F01','Hola. Estoy aquí.'),
('F02','Buenos días. Vamos paso a paso; primero revisamos el circuito y después comprobamos el resultado.'),
('F03','¿Seguimos con el tema? Si prefieres, hacemos una pausa.'),
('F04','La resistencia es de 4,7 kΩ y la corriente es de 2,5 mA.'),
('F05','En este ejemplo, V = I × R; veinte voltios divididos entre diez ohmios son dos amperios.'),
('F06','La sesión ficticia empieza a las 7:05 p. m. del 23 de noviembre.'),
('F07','Bogotá, mecatrónica, Kirchhoff, ESP32 y USB.'),
('F08','Recuerda: este es un ejemplo ficticio, sin guardar información.'),
('F09','No son quince: son cincuenta. La diferencia importa.'),
('F10','Primero, abre el ejemplo. Después, revisa la fuente. Por último, termina.'),
('F11','La última palabra es azul.')]
TEXTS += [('F12',' '.join(dict(TEXTS)[i] for i in ['F02','F04','F05','F09','F10'])*3),('F00','')]

def verbalize(text):
    # Contrato deliberadamente acotado al corpus; no es normalizador universal.
    for original, spoken in [
        ('4,7 kΩ','cuatro coma siete kiloohmios'),('2,5 mA','dos coma cinco miliamperios'),
        ('V = I × R','voltaje es igual a corriente por resistencia'),
        ('7:05 p. m.','siete y cinco de la tarde'),('23 de noviembre','veintitrés de noviembre'),
        ('ESP32','E ese pe treinta y dos'),('USB','u ese be')]:
        text = text.replace(original,spoken)
    return text

def segments(text):
    return [(s, index==0) for block in text.split('\n\n',7) if block.strip()
            for index,s in enumerate(re.split(SPLIT,block.strip(),maxsplit=6))]

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def source_paths():
    return [ROOT/'src/voice/kokoro-briefing.py',ROOT/'src/voice/briefing.cjs',
            MODELS/'kokoro-v1.0.onnx',MODELS/'voices-v1.0.bin',
            *sorted((MODELS/'packages/kokoro_onnx').rglob('*.py'))]

def audio_stats(samples, rate):
    import numpy as np
    # Ventanas 10 ms; RMS absoluto <= -45 dBFS. No es detector de fonemas.
    size = round(rate*.01)
    windows = [samples[i:i+size] for i in range(0,len(samples),size)]
    quiet = [float(np.sqrt(np.mean(w*w))) <= 10**(-45/20) for w in windows]
    lead=0; tail=0
    for flag in quiet:
        if not flag: break
        lead+=1
    for flag in reversed(quiet):
        if not flag: break
        tail+=1
    return {'seconds':len(samples)/rate,'rate':rate,'frames':len(samples),
            'leading_quiet_ms':min(lead*10,len(samples)/rate*1000),
            'trailing_quiet_ms':min(tail*10,len(samples)/rate*1000),
            'peak':float(np.max(np.abs(samples))),
            'rms':float(np.sqrt(np.mean(samples*samples)))}

def render(voice,text,profile):
    import numpy as np
    started=time.perf_counter(); parts=[]; details=[]; first=None; rate=None
    # Modelo de consumidor virtual: empieza al llegar el primer segmento.
    playhead=0.; starvation=0.; max_queue=0.
    for sentence, block_start in segments(text):
        t=time.perf_counter()
        audio,rate=voice.create(sentence,voice='ef_dora',lang='es',speed=.95)
        ready=time.perf_counter()-started
        if first is None: first=ready; playhead=ready
        else: starvation+=max(0.,ready-playhead)
        pause=PROFILES[profile][1 if block_start else 0] if parts else 0.
        if pause: parts.append(np.zeros(round(rate*pause),dtype=audio.dtype))
        parts.append(audio)
        playhead=max(playhead,ready)+pause+len(audio)/rate
        queue=max(0.,playhead-ready); max_queue=max(max_queue,queue)
        phonemes=voice.tokenizer.phonemize(sentence,'es')
        token_count=len(voice.tokenizer.tokenize(phonemes,limit=None))
        details.append({'text':sentence,'ready_s':ready,'call_s':ready-(t-started),
                        'audio_s':len(audio)/rate,'pause_added_s':pause,
                        'token_ids_count':token_count,'queue_after_s':queue,
                        **audio_stats(audio,rate)})
    if not parts:
        return None,{'skipped_empty':True,'calls':0,'wall_s':time.perf_counter()-started}
    end_pause=PROFILES[profile][2]
    parts.append(np.zeros(round(rate*end_pause),dtype=audio.dtype))
    samples=np.concatenate(parts)
    elapsed=time.perf_counter()-started
    return samples,{'skipped_empty':False,'calls':len(details),'wall_s':elapsed,
        'first_segment_ready_s':first,'full_file_ready_s':elapsed,
        'rtf':elapsed/(len(samples)/rate),'segments':details,
        'token_ids_count':sum(x['token_ids_count'] for x in details),
        'queue_simulated':{'max_buffered_s':max_queue,'starvation_after_start_s':starvation,
                           'tail_after_last_ready_s':playhead-details[-1]['ready_s']+end_pause},
        'tail_added_s':end_pause,**audio_stats(samples,rate)}

def writewav(path,samples,rate):
    import numpy as np
    with wave.open(str(path),'wb') as wav:
        wav.setparams((1,2,rate,0,'NONE','not compressed'))
        wav.writeframes((np.clip(samples,-1,1)*32767).astype('<i2').tobytes())

def run(run_id):
    if not re.fullmatch('[a-z0-9-]+',run_id): raise ValueError('ID inválido')
    out=AREA/'comparaciones'/run_id
    out.mkdir(parents=True,exist_ok=False)
    sys.dont_write_bytecode=True
    sys.path.insert(0,str(MODELS/'packages'))
    import numpy as np
    from kokoro_onnx import Kokoro
    before={p.relative_to(ROOT).as_posix():digest(p) for p in source_paths()}
    evidence={'run_id':run_id,'synthetic_only':True,'human_listened':False,
              'source_before':before,'profiles':PROFILES,'python':sys.version,
              'versions':{n:importlib.metadata.version(n) for n in ['kokoro-onnx','onnxruntime','numpy','phonemizer']},
              'rows':[],'errors':[]}
    def save(): (out/'evidence.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2),encoding='utf-8')
    save()
    start=time.perf_counter()
    voice=Kokoro(str(MODELS/'kokoro-v1.0.onnx'),str(MODELS/'voices-v1.0.bin'))
    evidence['load_s']=time.perf_counter()-start
    evidence['backend']=voice.sess.get_providers() if hasattr(voice,'sess') else 'see runtime source'
    np.random.seed(20261120)
    # Primera llamada aislada al modelo; las tres rondas siguientes son calientes.
    samples,info=render(voice,TEXTS[0][1],'control')
    writewav(out/'primer-uso-control.wav',samples,info['rate'])
    evidence['first_call']=info
    for repetition in range(3):
        order=list(PROFILES); order=order[repetition:]+order[:repetition]
        for profile in order:
            for fixture_id,literal in TEXTS:
                spoken=literal if profile=='control' else verbalize(literal)
                try:
                    samples,info=render(voice,spoken,profile)
                    record={'profile':profile,'round':repetition,'fixture':fixture_id,
                            'literal':literal,'spoken':spoken,**info}
                    if samples is not None:
                        path=out/f'{fixture_id}-{profile}-r{repetition}.wav'
                        writewav(path,samples,info['rate'])
                        record.update(file=path.name,sha256=digest(path),bytes=path.stat().st_size)
                    evidence['rows'].append(record); save()
                except Exception as error:
                    evidence['errors'].append({'profile':profile,'round':repetition,'fixture':fixture_id,
                                               'error':type(error).__name__+': '+str(error)})
                    save(); raise
            print(f'{profile} ronda {repetition}: completada',flush=True)
    # Copias de escucha con etiquetas opacas y RMS común; originales intactos.
    blind=out/'escucha'; blind.mkdir()
    rng=random.Random(20261120); key=[]
    for fixture_id,_ in TEXTS:
        rows=[r for r in evidence['rows'] if r['round']==0 and r['fixture']==fixture_id and 'file' in r]
        rng.shuffle(rows)
        for index,row in enumerate(rows):
            with wave.open(str(out/row['file']),'rb') as wav:
                values=np.frombuffer(wav.readframes(wav.getnframes()),dtype='<i2').astype(np.float32)/32767
            rms=float(np.sqrt(np.mean(values*values))); peak=float(np.max(np.abs(values)))
            gain=min(.08/rms,.98/peak)
            name=f'{fixture_id}-{chr(65+index)}.wav'
            writewav(blind/name,values*gain,row['rate'])
            key.append({'label':name,'profile':row['profile'],'gain':gain,'sha256':digest(blind/name)})
    evidence['blind_key']=key
    evidence['source_after']={p.relative_to(ROOT).as_posix():digest(p) for p in source_paths()}
    evidence['source_unchanged']=evidence['source_after']==before
    save()
    (out/'escucha.csv').write_text('etiqueta,dispositivo,evaluador,calidez_1_5,pronunciacion,final_completo,pausas,observaciones\n'+
                                  '\n'.join(k['label']+',,,,,,,' for k in key)+'\n',encoding='utf-8')
    print(str(out),flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('--run-id',required=True)
    run(parser.parse_args().run_id)
