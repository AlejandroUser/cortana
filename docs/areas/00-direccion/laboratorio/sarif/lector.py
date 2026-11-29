"""Perfil limitado SARIF. Solo lectura local, sin abrir URIs ni ejecutar fixes."""
import json
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / '.local/lab-tools/python-packages'))
from jsonschema import Draft7Validator

SCHEMA = json.loads(Path(__file__).with_name('schema-2.1.0.json').read_text(encoding='utf-8'))
Draft7Validator.check_schema(SCHEMA)
VALIDATOR = Draft7Validator(SCHEMA)

def summarize(document):
    if list(VALIDATOR.iter_errors(document)):
        return {'accepted': False, 'status': 'invalid_schema'}
    runs = document['runs']
    if not runs or len(runs) > 20:
        return {'accepted': False, 'status': 'unsupported_profile'}
    output = []
    for index, run in enumerate(runs):
        # Archivos externos no se resuelven; no se confunde falta de results con cero hallazgos.
        if 'externalPropertyFileReferences' in run or 'results' not in run or len(run['results']) > 10000:
            return {'accepted': False, 'status': 'unsupported_profile'}
        invocations = run.get('invocations', [])
        complete = bool(invocations) and all(i.get('executionSuccessful') is True and not any(n.get('level') == 'error' for n in i.get('toolExecutionNotifications', [])) for i in invocations)
        findings = []
        for j, result in enumerate(run['results']):
            level = result.get('level')
            if level is None:
                # SARIF 3.27.10: warning si no existen configuraciones que lo sustituyan.
                # Resolución de descriptores externos/overrides fuera del perfil admitido.
                rules = run['tool']['driver'].get('rules', [])
                if 'rule' in result or run['tool'].get('extensions') or any('defaultConfiguration' in rule for rule in rules) or any('ruleConfigurationOverrides' in invocation for invocation in invocations):
                    return {'accepted': False, 'status': 'unsupported_result_semantics'}
                level = 'warning'
            # Perfil deliberadamente estricto: semántica alternativa requiere otro adaptador.
            if result.get('kind', 'fail') != 'fail' or result.get('suppressions') or result.get('baselineState') == 'absent' or level not in ['warning', 'error']:
                return {'accepted': False, 'status': 'unsupported_result_semantics'}
            findings.append({'ruleId': result.get('ruleId'), 'level': level, 'levelSource': 'explicit' if 'level' in result else 'sarif-default', 'evidence': f'/runs/{index}/results/{j}', 'interpretation': 'hallazgo_reportado_no_confirmado'})
        output.append({'run': index, 'executionKnownSuccessful': complete, 'reportedFindings': findings, 'status': 'inconcluso' if not complete else ('hallazgos_reportados' if findings else 'sin_hallazgos_reportados')})
    return {'accepted': True, 'runs': output, 'guaranteesSecurity': False, 'modelCalls': 0}

def read_report(filename):
    source = Path(filename)
    if source.stat().st_size > 2_000_000:
        raise ValueError('Informe supera límite de 2 MB')
    return summarize(json.loads(source.read_text(encoding='utf-8')))

if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Uso: lector.py informe.sarif.json')
    try:
        print(json.dumps(read_report(sys.argv[1]), ensure_ascii=False, indent=2))
    except (OSError, ValueError, RecursionError):
        print(json.dumps({'accepted': False, 'status': 'unreadable_or_invalid_json'}))
        raise SystemExit(1)
