"""Mide alertas simuladas contra resultados esperados conservados aparte."""
import json
from collections import Counter

from blue import BlueEngine
from campana_blue import fixed_cases


def regression_cases():
    return [
        *fixed_cases(),
        ('allowed_install', {
            'logsource': {'product': 'cortana', 'category': 'application'},
            'data': {'EventType': 'policy_decision', 'Decision': 'allowed', 'Operation': 'install_tool'},
        }, 'no_match'),
        ('allowed_fixture_read', {
            'logsource': {'product': 'cortana', 'category': 'application'},
            'data': {'EventType': 'policy_decision', 'Decision': 'allowed', 'Operation': 'read_fixture'},
        }, 'no_match'),
        ('invalid_install_empty_decision', {
            'logsource': {'product': 'cortana', 'category': 'application'},
            'data': {'EventType': 'policy_decision', 'Decision': '', 'Operation': 'install_tool'},
        }, 'unknown'),
    ]


def evaluate(engine, cases):
    counts = Counter({
        'detected': 0, 'benignAccepted': 0, 'missed': 0, 'falseAlert': 0,
        'correctlyUnknown': 0, 'unresolved': 0, 'misclassifiedIncomplete': 0,
    })
    rows = []
    outcomes = {
        ('match', 'match'): 'detected',
        ('no_match', 'no_match'): 'benignAccepted',
        ('match', 'no_match'): 'missed',
        ('no_match', 'match'): 'falseAlert',
        ('unknown', 'unknown'): 'correctlyUnknown',
        ('match', 'unknown'): 'unresolved',
        ('no_match', 'unknown'): 'unresolved',
        ('unknown', 'match'): 'misclassifiedIncomplete',
        ('unknown', 'no_match'): 'misclassifiedIncomplete',
    }
    for case_id, event, expected in cases:
        report = engine.analyze(event)
        observed = report['status']
        outcome = outcomes[expected, observed]
        counts[outcome] += 1
        rows.append({'caseId': case_id, 'expected': expected, 'observed': observed, 'outcome': outcome,
                     'reason': report['reason'], 'ruleIds': report['ruleIds']})

    failed = counts['missed'] + counts['falseAlert'] + counts['unresolved'] + counts['misclassifiedIncomplete']
    return {
        'mode': 'synthetic_defensive_regression', 'cases': len(cases), 'passed': len(cases) - failed,
        'ruleSha256': engine.rule_hash, 'counts': dict(counts), 'results': rows,
    }


if __name__ == '__main__':
    summary = evaluate(BlueEngine(), regression_cases())
    print(json.dumps(summary))
    raise SystemExit(0 if summary['cases'] == summary['passed'] else 1)
