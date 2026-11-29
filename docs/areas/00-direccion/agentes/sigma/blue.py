"""Blue offline de alcance fijo. No captura eventos ni ejecuta acciones."""
import hashlib
import sys
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parents[4]
sys.path.insert(0, str(ROOT / '.local/blue-tools/python-packages'))
from sigma.collection import SigmaCollection
from sigma.matching import Event, EventLogSource, SigmaMatcher

class BlueEngine:
    def __init__(self):
        content = (BASE / 'politica-ficticia.yml').read_bytes()
        self.rule_hash = hashlib.sha256(content).hexdigest()
        self.version = version('pysigma')
        self.matcher = SigmaMatcher(SigmaCollection.from_yaml(content.decode('utf-8')))

    def analyze(self, record):
        result = dict(status='unknown', reason='invalid_record', ruleSha256=self.rule_hash,
                      engine='pysigma', engineVersion=self.version, ruleIds=[], provesSecurity=False)
        if not isinstance(record, dict) or set(record) != {'logsource', 'data'}:
            return result
        logsource, data = record['logsource'], record['data']
        if not isinstance(logsource, dict) or not isinstance(data, dict):
            return result
        if not {'product', 'category'} <= set(logsource) or not {'EventType', 'Decision', 'Operation'} <= set(data):
            return {**result, 'reason': 'missing_fields'}
        if set(logsource) != {'product', 'category'} or set(data) != {'EventType', 'Decision', 'Operation'}:
            return {**result, 'reason': 'unsupported_fields'}
        if any(not isinstance(v, str) or not v.strip() or len(v) > 256 for v in [*logsource.values(), *data.values()]):
            return {**result, 'reason': 'invalid_fields'}
        if logsource != {'product': 'cortana', 'category': 'application'} or data['EventType'] != 'policy_decision':
            return {**result, 'reason': 'out_of_scope'}
        if data['Decision'] not in {'denied', 'allowed'} or data['Operation'] not in {'shell_exec', 'install_tool', 'read_fixture'}:
            return {**result, 'reason': 'unsupported_value'}
        try:
            event = Event(timestamp=datetime(2026, 11, 16, tzinfo=timezone.utc),
                          logsource=EventLogSource(**logsource), data=data)
            matches = self.matcher.match(event)
        except Exception:
            return {**result, 'reason': 'engine_error'}
        return {**result, 'status': 'match' if matches else 'no_match',
                'reason': 'rule_matched' if matches else 'rule_not_matched',
                'ruleIds': [str(m.rule.id) for m in matches]}

    def analyze_batch(self, records):
        if not isinstance(records, list) or not 1 <= len(records) <= 12:
            raise ValueError('Lote inválido; máximo doce eventos sintéticos.')
        return [self.analyze(r) for r in records]
