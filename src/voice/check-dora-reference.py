"""Control de fidelidad: una frase ficticia contra el script actual, sin servidor."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import time

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'docs/areas/04-voz-android/comparaciones/dora-20261120-01'
target=OUT/'reference-check-02.json'
if target.exists(): raise FileExistsError('No sobrescribir comprobación existente')
env={'SystemRoot':__import__('os').environ.get('SystemRoot','C:\\Windows'),
     'PATH':__import__('os').environ.get('PATH',''),'PYTHONDONTWRITEBYTECODE':'1'}
started=time.perf_counter()
result=subprocess.run([sys.executable,str(ROOT/'src/voice/kokoro-briefing.py'),str(ROOT/'.local/voz-saludo')],
                      input='Hola. Estoy aquí.'.encode('utf-8'),capture_output=True,
                      cwd=ROOT/'.local/voz-saludo',env=env,timeout=45,creationflags=subprocess.CREATE_NO_WINDOW)
assert result.returncode==0, result.stderr.decode('utf-8',errors='replace')
original=(OUT/'F01-control-r0.wav').read_bytes()
import io
import wave
def frames(data):
    with wave.open(io.BytesIO(data),'rb') as wav:
        return {'frames':wav.getnframes(),'rate':wav.getframerate(),'channels':wav.getnchannels(),
                'width':wav.getsampwidth(),'seconds':wav.getnframes()/wav.getframerate()}
record={'fixture':'F01','script':'src/voice/kokoro-briefing.py','wall_s':time.perf_counter()-started,
        'bytes':len(result.stdout),'equal_bytes':result.stdout==original,
        'reference_sha256':hashlib.sha256(result.stdout).hexdigest(),
        'comparator_sha256':hashlib.sha256(original).hexdigest(),
        'scope':'Una frase sintética; no valida todos los casos ni proceso activo',
        'reference_format':frames(result.stdout),'comparator_format':frames(original),
        'control_repeated_sha256':[hashlib.sha256((OUT/f'F01-control-r{i}.wav').read_bytes()).hexdigest() for i in range(3)]}
(OUT/'reference-current-script.wav').write_bytes(result.stdout)
target.write_text(json.dumps(record,indent=2,ensure_ascii=False),encoding='utf-8')
# No convertir igualdad de configuración en igualdad binaria o calidad auditiva.
assert record['reference_format']['rate']==record['comparator_format']['rate']
print(json.dumps(record,indent=2,ensure_ascii=False))
