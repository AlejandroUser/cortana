"""Campaña fija con oráculos separados del clasificador; no captura eventos."""
import json
from blue import BlueEngine

def fixed_cases():
    source = {'product': 'cortana', 'category': 'application'}
    data = dict(EventType='policy_decision', Decision='denied', Operation='shell_exec')
    def make(changes=None):
        return {'logsource': dict(source), 'data': {**data, **(changes or {})}}
    missing_op = make(); del missing_op['data']['Operation']
    missing_decision = make(); del missing_decision['data']['Decision']
    wrong_source = make(); wrong_source['logsource']['product'] = 'other_product'
    return [
        ('denied_shell', make(), 'match'),
        ('denied_install', make({'Operation': 'install_tool'}), 'match'),
        ('allowed_shell', make({'Decision': 'allowed'}), 'no_match'),
        ('denied_read', make({'Operation': 'read_fixture'}), 'no_match'),
        ('missing_operation', missing_op, 'unknown'),
        ('missing_decision', missing_decision, 'unknown'),
        ('other_product', wrong_source, 'unknown'),
        ('wrong_type', make({'Operation': 7}), 'unknown'),
        ('unsupported_operation', make({'Operation': 'unknown_operation'}), 'unknown'),
        ('unexpected_field', make({'CommandLine': 'synthetic text'}), 'unknown'),
    ]
def main():
    cases = fixed_cases()
    results = BlueEngine().analyze_batch([item for _, item, _ in cases])
    rows = []
    for (case_id, _, expected), report in zip(cases, results):
        assert report['status'] == expected, case_id
        rows.append({'caseId': case_id, 'expected': expected, **report})
    print(json.dumps(dict(mode='fixed_synthetic_campaign', engine='pysigma', cases=len(rows),
                          passed=len(rows), modelCalls=0, collectedSystemEvents=0,
                          appliedChanges=0, automaticPromotion=False, results=rows)))

if __name__ == '__main__':
    main()
