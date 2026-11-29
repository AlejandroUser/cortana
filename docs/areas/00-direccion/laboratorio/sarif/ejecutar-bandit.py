"""Ejecuta exclusivamente Bandit sobre los dos fixtures, nunca el código analizado."""
import json
import os
from pathlib import Path
import subprocess
import sys
from lector import ROOT, read_report

folder = Path(__file__).resolve().parent
packages = ROOT / '.local/lab-tools/bandit-packages'
env = os.environ.copy()
env['PYTHONPATH'] = str(packages)
results = []
for variant in ['antes', 'despues']:
    source = folder / 'proyecto-ficticio' / (variant + '.py')
    target = folder / ('bandit-' + variant + '.sarif.json')
    command = [sys.executable, '-m', 'bandit', str(source), '-f', 'sarif', '-o', str(target)]
    process = subprocess.run(command, env=env, capture_output=True, text=True, timeout=60)
    if process.returncode not in [0, 1] or not target.exists():
        raise RuntimeError('Bandit no generó el informe: ' + process.stderr[-1500:])
    document = json.loads(target.read_text(encoding='utf-8'))
    summary = read_report(target)
    rules = sorted(r.get('ruleId') for run in document.get('runs', []) for r in run.get('results', []))
    results.append({'variant': variant, 'exitCode': process.returncode, 'rules': rules, 'reader': summary, 'tool': document['runs'][0]['tool']['driver']})
report = {'analyzerReal': True, 'fixtureExecuted': False, 'modelCalls': 0, 'results': results}
(folder / 'resultado-bandit.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(report, ensure_ascii=False, indent=2))
assert results[0]['rules'] == ['B307', 'B324'], 'Revisar hallazgos inesperados antes de aceptar'
assert results[1]['rules'] == [], 'La variante corregida conserva hallazgos'
assert all(r['reader']['accepted'] for r in results), 'El lector rechaza salida real: revisar compatibilidad'
