"""Repeticiones TTS con el mismo texto; no reproduce sonido ni cambia corpus STT."""
import json
from pathlib import Path
import time
import wave
from piper import PiperVoice, SynthesisConfig
from evaluate import BASE, audio_info, own_resources

target = BASE/'tts-repetitions'
target.mkdir(exist_ok=False)
start = time.perf_counter()
voice = PiperVoice.load(BASE/'models/piper/es_ES-carlfm-x_low.onnx', download_dir=BASE/'tmp')
load = time.perf_counter()-start
config = SynthesisConfig(noise_scale=0.0, noise_w_scale=0.0)
rows = []
for repetition in range(3):
    for fixture_id, text in [('01','La fuente entrega doce voltios y dos amperios.'),
                             ('08','V = I × R; 12 V / 6 Ω = 2 A.')]:
        path = target/f'{fixture_id}-{repetition}.wav'
        start = time.perf_counter()
        with wave.open(str(path),'wb') as wav:
            voice.synthesize_wav(text,wav,syn_config=config)
        elapsed = time.perf_counter()-start
        rows.append({'id':fixture_id,'repetition':repetition,'text':text,'synthesis_s':elapsed,**audio_info(path)})
        print(f'TTS {fixture_id} ronda {repetition}: {elapsed:.4f}s',flush=True)
(BASE/'tts-repeated.json').write_text(json.dumps({'load_s':load,'rows':rows,
    'resources':own_resources(),'listened':False},ensure_ascii=False,indent=2),encoding='utf-8')
