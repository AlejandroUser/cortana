"""Conserva evidencia sintética del ensayo final dentro del registro del área."""
import hashlib
import json
from pathlib import Path
import platform
import statistics

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT/'.local/voice-eval'
AREA = ROOT/'docs/areas/04-voz-android'
def read(name):
    return json.loads((BASE/name).read_text(encoding='utf-8-sig'))

stt = read('stt-final-02.json')
assert len(stt) == 6 and all(r['exit_code'] == 0 and len(r['rows']) == 7 for r in stt)
summary = []
for engine in ('cpp','faster'):
    records = [r for r in stt if r['engine'] == engine]
    errors = [sum(x['word_errors'] for x in r['rows'] if x['reference_words']) for r in records]
    assert len(set(errors)) == 1
    summary.append({'engine':engine, 'wall_s':[r['wall_s'] for r in records],
        'median_wall_s':statistics.median(r['wall_s'] for r in records),
        'median_cpu_s':statistics.median(r['cpu_s'] for r in records),
        'peak_mib':max(r.get('peak_working_set_bytes') or r.get('peak_working_set_bytes_sampled') for r in records)/1048576,
        'word_errors':errors[0], 'reference_words':55, 'wer':errors[0]/55,
        'silence_outputs':[r['rows'][-1]['text'] for r in records]})
artifacts = {}
for p in BASE.rglob('*'):
    if p.is_file() and str(p.relative_to(BASE)).split('\\')[0] in {'models','downloads','wheels','licenses'}:
        artifacts[p.relative_to(BASE).as_posix()] = {'bytes':p.stat().st_size,
            'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
code = {p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest()
        for p in (ROOT/'src/voice').glob('*') if p.is_file()}
evidence = {'date':'2026-11-15','python':platform.python_version(),
    'platform':platform.platform(),'processor':platform.processor(),
    'hardware_observed':{'cpu':'AMD Ryzen 5 5600G with Radeon Graphics','cores':6,
        'logical_processors':12,'ram_bytes':16505688064,'windows':'Windows 11 Pro 10.0.26200 64-bit'},
    'downloaded_artifact_bytes':sum(v['bytes'] for k,v in artifacts.items() if k.split('/')[0] != 'licenses'),
    'artifacts':artifacts,'code_hashes':code,'summary':summary,'stt_final':stt,
    'tts_first':read('tts.json'),'tts_repeated':read('tts-repeated.json'),
    'official_hash_verification':read('provenance-verified.json'),
    'initial_failed_attempt':'../../../.local/voice-eval/stt.json',
    'superseded_resources':'../../../.local/voice-eval/stt-compatible-01.json',
    'acceptance':{'comparison_executed':True,'listening':False,'real_microphone':False,
        'ollama_contention':False,'android':False,'integrated':False}}
target = AREA/'EVIDENCIA-VA02.json'
if target.exists():
    raise FileExistsError('Evidencia ya existe; revisar antes de sobrescribir')
target.write_text(json.dumps(evidence,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False,indent=2))
print('Descargas conservadas:',evidence['downloaded_artifact_bytes'])
