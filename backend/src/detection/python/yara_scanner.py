import hashlib
import json
import pathlib
import sys

MAX_BYTES = 2 * 1024 * 1024  # 2 MiB hard cap
RULES_DIR = pathlib.Path(__file__).resolve().parent.parent / "rules"


def scan_bytes(data: bytes, rules_dir: pathlib.Path = RULES_DIR) -> dict:
    if not isinstance(data, (bytes, bytearray)) or len(data) == 0:
        return {
            "status": "unknown",
            "reason": "empty_input",
            "sizeBytes": 0,
            "sha256": None,
            "matches": [],
            "engine": "yara-x",
        }
    if len(data) > MAX_BYTES:
        return {
            "status": "unknown",
            "reason": "size_limit_exceeded",
            "sizeBytes": len(data),
            "sha256": None,
            "matches": [],
            "engine": "yara-x",
        }

    sha256 = hashlib.sha256(data).hexdigest()

    try:
        import yara_x  # type: ignore[import-not-found]
    except Exception:
        return {
            "status": "unknown",
            "reason": "yara_x_unavailable",
            "sizeBytes": len(data),
            "sha256": sha256,
            "matches": [],
            "engine": "yara-x",
        }

    rule_files = sorted(rules_dir.glob("*.yar"))
    if not rule_files:
        return {
            "status": "unknown",
            "reason": "no_rules_loaded",
            "sizeBytes": len(data),
            "sha256": sha256,
            "matches": [],
            "engine": "yara-x",
        }

    try:
        compiler = yara_x.Compiler()
        for rf in rule_files:
            compiler.add_source(rf.read_text(encoding="utf-8"))
        rules = compiler.build()
        scanner = yara_x.Scanner(rules)
        scanner.set_timeout(5)
        results = scanner.scan(bytes(data))

        matches = []
        for rule in results.matching_rules:
            meta = {}
            if hasattr(rule, "metadata"):
                for k, v in rule.metadata:
                    meta[str(k)] = v
            matches.append(
                {
                    "rule": str(rule.identifier),
                    "description": str(meta.get("description", "")),
                    "severity": str(meta.get("severity", "medium")),
                    "category": str(meta.get("category", "generic")),
                }
            )

        return {
            "status": "match" if matches else "no_match",
            "sizeBytes": len(data),
            "sha256": sha256,
            "rulesLoaded": len(rule_files),
            "matches": matches,
            "engine": "yara-x",
        }
    except Exception:
        return {
            "status": "unknown",
            "reason": "scan_error",
            "sizeBytes": len(data),
            "sha256": sha256,
            "matches": [],
            "engine": "yara-x",
        }


def main() -> None:
    payload = sys.stdin.buffer.read(MAX_BYTES + 1)
    result = scan_bytes(payload)
    sys.stdout.write(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
