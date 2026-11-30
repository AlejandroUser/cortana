import unittest
from sigma_events import evaluate_events


class SigmaWindowsEventsTests(unittest.TestCase):
    def test_powershell_encoded_matches(self):
        out = evaluate_events(
            [{"recordId": 10, "eventId": 4104, "channel": "Microsoft-Windows-PowerShell/Operational", "message": "powershell -EncodedCommand SQBFAFgA"}]
        )
        self.assertEqual(out["status"], "ok")
        self.assertEqual(out["results"][0]["status"], "match")
        self.assertTrue(any("t1059.001" in t for t in out["results"][0]["matches"][0]["tags"]))

    def test_defender_disabled_and_log_clear_match(self):
        out = evaluate_events(
            [
                {"recordId": 11, "eventId": 5001, "channel": "Microsoft-Windows-Windows Defender/Operational", "message": "Real-time protection disabled"},
                {"recordId": 12, "eventId": 104, "channel": "System", "message": "The Application log file was cleared."},
            ]
        )
        self.assertEqual(out["results"][0]["status"], "match")
        self.assertEqual(out["results"][1]["status"], "match")

    def test_benign_event_no_match_and_malformed_unknown(self):
        out = evaluate_events(
            [
                {"recordId": 13, "eventId": 4104, "channel": "Microsoft-Windows-PowerShell/Operational", "message": "Get-Date"},
                {"bad": "event"},
            ]
        )
        self.assertEqual(out["results"][0]["status"], "no_match")
        self.assertEqual(out["results"][1]["status"], "unknown")


if __name__ == "__main__":
    unittest.main()
