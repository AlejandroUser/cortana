"""Offline fixture only: parses and matches with pySigma, no event collection."""
import json
import sys
from pathlib import Path
from datetime import datetime, timezone
from importlib.metadata import version

BASE = Path(__file__).resolve().parent
ROOT = BASE.parents[4]
sys.path.insert(0, str(ROOT / '.local/blue-tools/python-packages'))
from sigma.collection import SigmaCollection
from sigma.matching import Event, EventLogSource, SigmaMatcher
from sigma.exceptions import SigmaConditionError

def main():
    collection = SigmaCollection.from_yaml((BASE / 'politica-ficticia.yml').read_text(encoding='utf-8'))
    matcher = SigmaMatcher(collection)
    seed = dict(EventType='policy_decision', Decision='denied', Operation='shell_exec')
    cases = [
        ('denied_shell', seed, 'cortana', True),
        ('denied_install', {**seed, 'Operation': 'install_tool'}, 'cortana', True),
        ('allowed_shell', {**seed, 'Decision': 'allowed'}, 'cortana', False),
        ('denied_read', {**seed, 'Operation': 'read_fixture'}, 'cortana', False),
        ('missing_operation', dict(EventType='policy_decision', Decision='denied'), 'cortana', False),
        ('wrong_source', seed, 'other_product', False),
    ]
    results = []
    for case_id, data, product, expected in cases:
        event = Event(timestamp=datetime(2026, 11, 16, tzinfo=timezone.utc),
                      logsource=EventLogSource(category='application', product=product), data=data)
        matches = matcher.match(event)
        observed = bool(matches)
        assert observed == expected, case_id
        results.append(dict(id=case_id, expected=expected, observed=observed))
    malformed_rejected = False
    try:
        invalid = (BASE / 'politica-ficticia.yml').read_text(encoding='utf-8').replace('condition: selection', 'condition: missing_selector')
        SigmaMatcher(SigmaCollection.from_yaml(invalid))
    except SigmaConditionError:
        malformed_rejected = True
    assert malformed_rejected
    summary = dict(package='pysigma', version=version('pysigma'), synthetic=True,
                   eventCases=len(results), passed=len(results), invalidConditionRejected=True,
                   modelCalls=0, collectedSystemEvents=0, results=results,
                   interpretation='Pattern match of a synthetic denial; not proof of malware or policy enforcement.')
    (BASE / 'resultado-sigma01.json').write_text(json.dumps(summary, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(summary))

if __name__ == '__main__':
    main()
