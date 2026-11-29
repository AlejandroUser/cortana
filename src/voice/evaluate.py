"""VA-02. Ensayo offline; solo fixtures sintéticos, nunca micrófono ni servidor."""
import argparse
import ctypes
from ctypes import wintypes
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import unicodedata
import wave

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / '.local' / 'voice-eval'
FIXTURES = [
    ('01', 'La fuente entrega doce voltios y dos amperios.'),
    ('02', 'La resistencia mide cuatro coma siete kiloohmios.'),
    ('03', 'La corriente es de cero coma cinco miliamperios.'),
    ('04', 'Dos resistencias de diez ohmios en serie suman veinte ohmios.'),
    ('05', 'Recuerda: practicar las leyes de Kirchhoff mañana.'),
    ('06', 'V es igual a I por R. Doce dividido entre seis es igual a dos.'),
    ('07-silencio', ''),
]
os.environ.update(HF_HUB_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1',
                  HF_HOME=str(BASE / 'hf'), PYTHONDONTWRITEBYTECODE='1',
                  OMP_NUM_THREADS='4', MKL_NUM_THREADS='4')

def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')

def normalize(text):
    text = ''.join(c for c in unicodedata.normalize('NFD', text.lower())
                   if unicodedata.category(c) != 'Mn')
    return re.findall(r'[a-z0-9]+', text)

def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        new = [i]
        for j, y in enumerate(b, 1):
            new.append(min(new[-1]+1, row[j]+1, row[j-1]+(x != y)))
        row = new
    return row[-1]

def critical(text):
    # Esta vista no modifica el WER. Solo convierte los números del corpus.
    text = re.sub(r'(\d+)[,.](\d+)', r'\1 coma \2', text)
    text = ' '.join(normalize(text))
    for old, new in [('cuatro coma siete', '4.7'), ('cero coma cinco', '0.5'),
                     ('4 coma 7', '4.7'), ('0 coma 5', '0.5'),
                     ('veinte', '20'), ('doce', '12'), ('diez', '10'),
                     ('seis', '6'), ('dos', '2')]:
        text = re.sub(r'\b'+old+r'\b', new, text)
    numbers = re.findall(r'\b\d+(?:\.\d+)?\b', text)
    units = re.findall(r'\b(?:voltios?|amperios?|kiloohmios?|miliamperios?|ohmios?|ohms?)\b', text)
    return {'numbers': numbers, 'unit_tokens': units}

def audio_info(path):
    import numpy as np
    with wave.open(str(path), 'rb') as wav:
        info = {'rate': wav.getframerate(), 'channels': wav.getnchannels(),
                'width': wav.getsampwidth(), 'frames': wav.getnframes()}
        raw = wav.readframes(wav.getnframes())
    samples = np.frombuffer(raw, dtype='<i2').astype(np.float64)
    info.update(seconds=info['frames']/info['rate'], bytes=path.stat().st_size,
                sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                rms=float(np.sqrt(np.mean(samples*samples))),
                peak=int(np.abs(samples).max()))
    assert info['rate'] == 16000 and info['channels'] == 1 and info['width'] == 2
    return info

def synthesize():
    if (BASE/'fixtures').exists() or (BASE/'tts.json').exists():
        raise FileExistsError('Corpus existente; conservar y revisar antes de regenerar')
    from piper import PiperVoice, SynthesisConfig
    start = time.perf_counter()
    voice = PiperVoice.load(BASE/'models/piper/es_ES-carlfm-x_low.onnx',
                            download_dir=BASE/'tmp')
    load = time.perf_counter()-start
    out = BASE/'fixtures'
    out.mkdir(exist_ok=True)
    results = []
    # Fijar ruido a cero y preservar WAV/hash: reproducibilidad exacta del corpus conservado.
    config = SynthesisConfig(noise_scale=0.0, noise_w_scale=0.0)
    for fixture_id, text in FIXTURES + [('08-formula-tts', 'V = I × R; 12 V / 6 Ω = 2 A.')]:
        path = out/(fixture_id+'.wav')
        start = time.perf_counter()
        if text:
            with wave.open(str(path), 'wb') as wav:
                voice.synthesize_wav(text, wav, syn_config=config)
        else:
            with wave.open(str(path), 'wb') as wav:
                wav.setnchannels(1); wav.setsampwidth(2); wav.setframerate(16000)
                wav.writeframes(b'\0\0'*16000*3)
        elapsed = time.perf_counter()-start
        info = audio_info(path)
        assert (info['rms'] > 0) if text else (info['rms'] == 0)
        results.append({'id': fixture_id, 'text': text, 'synthesis_s': elapsed, **info})
        print(f'TTS {fixture_id}: {elapsed:.3f}s', flush=True)
    save(BASE/'tts.json', {'load_s': load, 'noise_scale': 0, 'noise_w_scale': 0,
                         'threads': 'Piper/ONNX default; no explicit limit',
                         'listened': False, 'fixtures': results})

def faster_worker(out):
    from faster_whisper import WhisperModel
    start = time.perf_counter()
    model = WhisperModel(str(BASE/'models/faster-base'), device='cpu',
                         compute_type='int8', cpu_threads=4, num_workers=1,
                         local_files_only=True)
    load = time.perf_counter()-start
    rows = []
    for fixture_id, _ in FIXTURES:
        start = time.perf_counter()
        segments, _ = model.transcribe(str(BASE/'fixtures'/(fixture_id+'.wav')),
            language='es', beam_size=5, best_of=5, temperature=0.0,
            condition_on_previous_text=False, vad_filter=False)
        text = ' '.join(s.text.strip() for s in segments).strip()
        rows.append({'id': fixture_id, 'text': text, 'inference_s': time.perf_counter()-start})
    save(out, {'load_s': load, 'rows': rows, 'worker_resources': own_resources()})

def own_resources():
    # venv/Scripts/python.exe es un lanzador: medir el trabajador real desde dentro.
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.GetCurrentProcess.restype = wintypes.HANDLE
    handle = kernel.GetCurrentProcess()
    getmem = ctypes.WinDLL('psapi', use_last_error=True).GetProcessMemoryInfo
    getmem.argtypes = [wintypes.HANDLE, ctypes.POINTER(Counters), wintypes.DWORD]
    mem = Counters(); mem.cb = ctypes.sizeof(mem)
    okmem = getmem(handle, ctypes.byref(mem), mem.cb)
    gettimes = kernel.GetProcessTimes
    gettimes.argtypes = [wintypes.HANDLE] + [ctypes.POINTER(wintypes.FILETIME)]*4
    times = [wintypes.FILETIME() for _ in range(4)]
    oktimes = gettimes(handle, *(ctypes.byref(t) for t in times))
    return {'peak_working_set_bytes': mem.PeakWorkingSetSize if okmem else None,
            'cpu_s': sum((t.dwHighDateTime << 32) + t.dwLowDateTime for t in times[2:])/1e7 if oktimes else None}

class Counters(ctypes.Structure):
    _fields_ = [('cb', wintypes.DWORD), ('PageFaultCount', wintypes.DWORD)] + [
        (x, ctypes.c_size_t) for x in ['PeakWorkingSetSize','WorkingSetSize',
        'QuotaPeakPagedPoolUsage','QuotaPagedPoolUsage','QuotaPeakNonPagedPoolUsage',
        'QuotaNonPagedPoolUsage','PagefileUsage','PeakPagefileUsage']]

def measured_process(command, prefix):
    # Contadores Windows del proceso hijo, no estimaciones ni RSS del padre.
    psapi = ctypes.WinDLL('psapi', use_last_error=True)
    getmem = psapi.GetProcessMemoryInfo
    getmem.argtypes = [wintypes.HANDLE, ctypes.POINTER(Counters), wintypes.DWORD]
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    gettimes = kernel.GetProcessTimes
    gettimes.argtypes = [wintypes.HANDLE] + [ctypes.POINTER(wintypes.FILETIME)]*4
    peak = 0
    start = time.perf_counter()
    with prefix.with_suffix('.stdout.txt').open('wb') as stdout, prefix.with_suffix('.stderr.txt').open('wb') as stderr:
        child = subprocess.Popen(command, stdout=stdout, stderr=stderr, cwd=BASE,
                                 creationflags=subprocess.CREATE_NO_WINDOW)
        while child.poll() is None:
            mem = Counters(); mem.cb = ctypes.sizeof(mem)
            if getmem(int(child._handle), ctypes.byref(mem), mem.cb):
                peak = max(peak, mem.PeakWorkingSetSize)
            if time.perf_counter()-start > 300:
                child.kill(); child.wait()
                raise TimeoutError('Ensayo excedió 300 s; proceso hijo detenido')
            time.sleep(0.03)
        times = [wintypes.FILETIME() for _ in range(4)]
        cpu = None
        if gettimes(int(child._handle), *(ctypes.byref(t) for t in times)):
            cpu = sum((t.dwHighDateTime << 32) + t.dwLowDateTime for t in times[2:])/1e7
    return {'wall_s': time.perf_counter()-start, 'cpu_s': cpu,
            'peak_working_set_bytes_sampled': peak or None, 'exit_code': child.returncode}

def evaluate(run_id):
    if not (BASE/'tts.json').exists():
        raise RuntimeError('Ejecutar primero --stage synth')
    if not re.fullmatch(r'[a-z0-9-]+', run_id):
        raise ValueError('ID de ensayo inválido')
    out = BASE/'results'/run_id
    out.mkdir(parents=True, exist_ok=False)
    exe = BASE/'whisper/Release/whisper-cli.exe'
    rows = []
    for repetition in range(3):
        order = ['cpp','faster'] if repetition % 2 == 0 else ['faster','cpp']
        for engine in order:
            prefix = out/f'{engine}-{repetition}'
            if engine == 'cpp':
                command = [str(exe), '-m', str(BASE/'models/ggml-base.bin'), '-l', 'es',
                    '-t', '4', '-p', '1', '-ng', '-bs', '5', '-bo', '5', '-tp', '0',
                    '-nf', '-mc', '0', '-otxt']
                command += [str(BASE/'fixtures'/(i+'.wav')) for i, _ in FIXTURES]
            else:
                command = [sys.executable, str(Path(__file__).resolve()),
                           '--worker', str(prefix.with_suffix('.json'))]
            metrics = measured_process(command, prefix)
            record = {'engine':engine, 'repetition':repetition, 'command':command, **metrics}
            if metrics['exit_code'] == 0:
                if engine == 'cpp':
                    texts = [{'id':i, 'text':(BASE/'fixtures'/(i+'.wav.txt')).read_text(encoding='utf-8').strip()}
                             for i, _ in FIXTURES]
                    stderr = prefix.with_suffix('.stderr.txt').read_text(encoding='utf-8', errors='replace')
                    match = re.search(r'load time\s*=\s*([\d.]+) ms', stderr)
                    record['load_s'] = float(match[1])/1000 if match else None
                else:
                    worker = json.loads(prefix.with_suffix('.json').read_text(encoding='utf-8'))
                    texts = worker['rows']; record['load_s'] = worker['load_s']
                    record['launcher_resources_not_worker'] = {
                        'cpu_s': record.pop('cpu_s'),
                        'peak_working_set_bytes_sampled': record.pop('peak_working_set_bytes_sampled')}
                    record.update(worker['worker_resources'])
                for item, (_, reference) in zip(texts, FIXTURES):
                    ref, hyp = normalize(reference), normalize(item['text'])
                    item.update(reference=reference, word_errors=distance(ref,hyp),
                        reference_words=len(ref), wer=distance(ref,hyp)/len(ref) if ref else None,
                        critical_reference=critical(reference), critical_observed=critical(item['text']))
                record['rows'] = texts
            rows.append(record)
            save(BASE/('stt-'+run_id+'.json'), rows)
            print(f"{engine} ronda {repetition}: {metrics['wall_s']:.3f}s, exit={metrics['exit_code']}", flush=True)
    if any(r['exit_code'] for r in rows):
        raise RuntimeError('Candidato falló; revisar evidencia, comparación incompleta')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--stage', choices=['synth','stt'])
    parser.add_argument('--run-id', default='compatible-01')
    parser.add_argument('--worker', type=Path)
    args = parser.parse_args()
    if args.worker:
        faster_worker(args.worker)
    elif args.stage == 'synth':
        synthesize()
    elif args.stage == 'stt':
        evaluate(args.run_id)
    else:
        parser.error('Elegir --stage synth o --stage stt')
