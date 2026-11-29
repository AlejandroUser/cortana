import unittest
from yara_scanner import scan_bytes


class YaraScannerTests(unittest.TestCase):
    def test_empty_returns_unknown(self):
        res = scan_bytes(b"")
        self.assertEqual(res["status"], "unknown")
        self.assertEqual(res["reason"], "empty_input")

    def test_benign_text_returns_no_match(self):
        res = scan_bytes(b"Informe tecnico semanal de seguridad defensiva sin scripts.")
        self.assertEqual(res["status"], "no_match")
        self.assertEqual(res["matches"], [])
        self.assertEqual(len(res["sha256"]), 64)

    def test_powershell_obfuscated_returns_match(self):
        sample = b"powershell.exe -EncodedCommand SQBFAFgA"
        res = scan_bytes(sample)
        self.assertEqual(res["status"], "match")
        rule_ids = {m["rule"] for m in res["matches"]}
        self.assertIn("suspicious_powershell_encoded", rule_ids)

    def test_office_macro_indicators_returns_match(self):
        sample = b"Sub AutoOpen()\nSet x = CreateObject(\"WScript.Shell\")\nEnd Sub"
        res = scan_bytes(sample)
        self.assertEqual(res["status"], "match")
        rule_ids = {m["rule"] for m in res["matches"]}
        self.assertIn("office_macro_indicators", rule_ids)

    def test_oversized_returns_unknown(self):
        res = scan_bytes(b"A" * (2 * 1024 * 1024 + 5))
        self.assertEqual(res["status"], "unknown")
        self.assertEqual(res["reason"], "size_limit_exceeded")


if __name__ == "__main__":
    unittest.main()
