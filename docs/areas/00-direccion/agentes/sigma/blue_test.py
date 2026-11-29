import unittest
from blue import BlueEngine
from regresion_defensiva import evaluate, regression_cases

def event(**changes):
    return {'logsource': {'product': 'cortana', 'category': 'application'},
            'data': dict(EventType='policy_decision', Decision='denied', Operation='shell_exec', **changes)}

class BlueTests(unittest.TestCase):
    def setUp(self):
        self.engine = BlueEngine()

    def test_real_match_and_complete_no_match(self):
        positive = self.engine.analyze(event())
        self.assertEqual(positive['status'], 'match')
        self.assertEqual(len(positive['ruleIds']), 1)
        control = event(); control['data']['Decision'] = 'allowed'
        self.assertEqual(self.engine.analyze(control)['status'], 'no_match')
        self.assertFalse(positive['provesSecurity'])

    def test_missing_never_becomes_clean_result(self):
        for field in ['EventType', 'Decision', 'Operation']:
            item = event(); del item['data'][field]
            self.assertEqual(self.engine.analyze(item)['reason'], 'missing_fields')

    def test_scope_values_and_types_are_unknown(self):
        wrong_source = event(); wrong_source['logsource']['product'] = 'windows'
        self.assertEqual(self.engine.analyze(wrong_source)['reason'], 'out_of_scope')
        for value in [None, [], {}, 1, '', 'x' * 257]:
            item = event(); item['data']['Operation'] = value
            self.assertEqual(self.engine.analyze(item)['status'], 'unknown')
        item = event(); item['data']['Operation'] = 'unrecognized_operation'
        self.assertEqual(self.engine.analyze(item)['reason'], 'unsupported_value')

    def test_oracles_and_extra_fields_are_rejected(self):
        item = event(); item['expected'] = 'match'
        self.assertEqual(self.engine.analyze(item)['status'], 'unknown')
        item = event(); item['data']['CommandLine'] = 'texto ficticio'
        self.assertEqual(self.engine.analyze(item)['reason'], 'unsupported_fields')

    def test_errors_not_reported_as_no_match_and_no_private_details(self):
        class Broken:
            def match(self, record):
                raise RuntimeError('SECRETO')
        self.engine.matcher = Broken()
        report = self.engine.analyze(event())
        self.assertEqual(report['status'], 'unknown')
        self.assertEqual(report['reason'], 'engine_error')
        self.assertNotIn('SECRETO', str(report))

    def test_batch_is_bounded_and_input_not_modified(self):
        item = event(); before = repr(item)
        self.assertEqual(len(self.engine.analyze_batch([item])), 1)
        self.assertEqual(repr(item), before)
        for batch in [[], [item] * 13, 'invalid']:
            with self.assertRaises(ValueError):
                self.engine.analyze_batch(batch)

    def test_regression_measures_baseline_and_reports_errors(self):
        cases = regression_cases()
        baseline = evaluate(self.engine, cases)
        self.assertEqual((baseline['passed'], baseline['cases']), (13, 13))
        self.assertEqual(baseline['counts']['detected'], 2)
        self.assertEqual(baseline['counts']['benignAccepted'], 4)
        self.assertEqual(baseline['counts']['correctlyUnknown'], 7)

        class ChangedEngine:
            rule_hash = 'test'
            statuses = iter(['no_match', 'match', 'unknown', 'no_match'])

            def analyze(self, _record):
                return {'status': next(self.statuses), 'reason': 'simulated', 'ruleIds': []}

        report = evaluate(ChangedEngine(), [cases[index] for index in (0, 2, 3, 4)])
        self.assertEqual(report['passed'], 0)
        for name in ('missed', 'falseAlert', 'unresolved', 'misclassifiedIncomplete'):
            self.assertEqual(report['counts'][name], 1)

if __name__ == '__main__':
    unittest.main()
