from datetime import datetime, timezone
import hashlib
import json
import pathlib
import sys

MAX_STDIN_BYTES = 4 * 1024 * 1024
RULES_FILE = pathlib.Path(__file__).resolve().parent.parent / "rules" / "sigma-windows" / "windows_defensive.yml"


def _service_for_channel(channel: str) -> str:
    lower = channel.lower()
    if "powershell" in lower:
        return "powershell"
    if "defender" in lower:
        return "windefend"
    if "taskscheduler" in lower:
        return "taskscheduler"
    return "system"


def evaluate_events(events: list, rules_path: pathlib.Path = RULES_FILE) -> dict:
    if not isinstance(events, list):
        return {"status": "unknown", "reason": "invalid_events_payload", "rulesSha256": None, "results": []}
    if not rules_path.exists():
        return {"status": "unknown", "reason": "rules_file_missing", "rulesSha256": None, "results": []}

    raw_rules = rules_path.read_text(encoding="utf-8")
    rules_sha256 = hashlib.sha256(raw_rules.encode("utf-8")).hexdigest()

    try:
        from sigma.collection import SigmaCollection  # type: ignore[import-not-found]
        from sigma.matching import Event, EventLogSource, SigmaMatcher  # type: ignore[import-not-found]
    except Exception:
        return {"status": "unknown", "reason": "pysigma_unavailable", "rulesSha256": rules_sha256, "results": []}

    try:
        collection = SigmaCollection.from_yaml(raw_rules)
        matcher = SigmaMatcher(collection)
        rule_meta = {}
        for rule in collection.rules:
            rid = str(rule.id or rule.title)
            rule_meta[rid] = {
                "ruleId": rid,
                "title": str(rule.title),
                "level": str(rule.level.name.lower() if hasattr(rule.level, "name") else (rule.level or "medium")),
                "tags": [str(t) for t in (rule.tags or [])],
            }
    except Exception:
        return {"status": "unknown", "reason": "rules_compile_error", "rulesSha256": rules_sha256, "results": []}

    results = []
    for idx, item in enumerate(events):
        if idx >= 300:
            results.append({"recordId": item.get("recordId") if isinstance(item, dict) else None, "status": "unknown", "reason": "batch_limit_exceeded", "matches": []})
            continue
        if not isinstance(item, dict) or not isinstance(item.get("eventId"), int) or not isinstance(item.get("recordId"), int):
            results.append({"recordId": None, "status": "unknown", "reason": "malformed_event", "matches": []})
            continue
        try:
            channel = str(item.get("channel", ""))
            ev = Event(
                timestamp=datetime.now(timezone.utc),
                logsource=EventLogSource(product="windows", service=_service_for_channel(channel)),
                data={"eventId": item["eventId"], "message": str(item.get("message", "")), "channel": channel},
            )
            matched = matcher.match(ev)
            hits = []
            for m in matched:
                rid = str(getattr(m, "id", None) or getattr(getattr(m, "rule", None), "id", None) or m)
                if rid in rule_meta:
                    hits.append(rule_meta[rid])
                else:
                    hits.append({"ruleId": rid, "title": rid, "level": "medium", "tags": []})
            results.append(
                {
                    "recordId": item["recordId"],
                    "eventId": item["eventId"],
                    "channel": channel,
                    "at": str(item.get("at", "")),
                    "status": "match" if hits else "no_match",
                    "matches": hits,
                }
            )
        except Exception:
            results.append({"recordId": item.get("recordId"), "status": "unknown", "reason": "match_error", "matches": []})

    return {
        "status": "ok",
        "rulesSha256": rules_sha256,
        "rulesCount": len(rule_meta),
        "evaluated": len(results),
        "results": results,
    }


def main() -> None:
    raw = sys.stdin.buffer.read(MAX_STDIN_BYTES + 1)
    if len(raw) > MAX_STDIN_BYTES:
        sys.stdout.write(json.dumps({"status": "unknown", "reason": "stdin_limit_exceeded", "results": []}))
        return
    try:
        payload = json.loads(raw.decode("utf-8") or "{}")
    except Exception:
        sys.stdout.write(json.dumps({"status": "unknown", "reason": "invalid_json", "results": []}))
        return
    out = evaluate_events(payload.get("events", []))
    sys.stdout.write(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()
