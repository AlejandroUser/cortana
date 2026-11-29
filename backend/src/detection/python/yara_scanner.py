import base64
import hashlib
import json
import pathlib
import sys
import time

MAX_BYTES = 2 * 1024 * 1024  # 2 MiB hard cap per sample
BATCH_MAX_TOTAL_BYTES = 16 * 1024 * 1024  # 16 MiB total stdin cap in --batch
BATCH_MAX_ITEMS = 50
BATCH_ITEM_TIMEOUT_SEC = 2
BATCH_TOTAL_TIMEOUT_SEC = 15.0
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


def _extract_matches(results) -> list[dict]:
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
    return matches


def scan_batch(lines: list[str], rules_dir: pathlib.Path = RULES_DIR) -> dict:
    started_total = time.perf_counter()
    try:
        import yara_x  # type: ignore[import-not-found]
    except Exception:
        return {
            "engine": "yara-x",
            "mode": "batch",
            "status": "unknown",
            "reason": "yara_x_unavailable",
            "results": [],
        }

    rule_files = sorted(rules_dir.glob("*.yar"))
    if not rule_files:
        return {
            "engine": "yara-x",
            "mode": "batch",
            "status": "unknown",
            "reason": "no_rules_loaded",
            "results": [],
        }

    try:
        t0 = time.perf_counter()
        compiler = yara_x.Compiler()
        for rf in rule_files:
            compiler.add_source(rf.read_text(encoding="utf-8"))
        rules = compiler.build()
        compile_ms = round((time.perf_counter() - t0) * 1000, 3)
    except Exception:
        return {
            "engine": "yara-x",
            "mode": "batch",
            "status": "unknown",
            "reason": "compile_error",
            "results": [],
        }

    out_results: list[dict] = []
    non_empty = [ln for ln in lines if ln.strip()]
    if len(non_empty) > BATCH_MAX_ITEMS:
        return {
            "engine": "yara-x",
            "mode": "batch",
            "status": "unknown",
            "reason": "batch_item_limit_exceeded",
            "results": [],
        }

    for idx, raw_line in enumerate(non_empty):
        if (time.perf_counter() - started_total) >= BATCH_TOTAL_TIMEOUT_SEC:
            out_results.append(
                {
                    "id": f"item-{idx}",
                    "status": "unknown",
                    "reason": "batch_timeout",
                    "sizeBytes": 0,
                    "sha256": None,
                    "matches": [],
                    "durationMs": 0.0,
                }
            )
            break

        item_t0 = time.perf_counter()
        try:
            obj = json.loads(raw_line)
            if not isinstance(obj, dict):
                raise ValueError("not_object")
            item_id = str(obj.get("id", f"item-{idx}"))[:120]
            b64 = obj.get("dataBase64")
            if not isinstance(b64, str) or not b64:
                out_results.append(
                    {
                        "id": item_id,
                        "status": "unknown",
                        "reason": "empty_input",
                        "sizeBytes": 0,
                        "sha256": None,
                        "matches": [],
                        "durationMs": round((time.perf_counter() - item_t0) * 1000, 3),
                    }
                )
                continue
            data = base64.b64decode(b64, validate=True)
        except Exception:
            out_results.append(
                {
                    "id": f"item-{idx}",
                    "status": "unknown",
                    "reason": "invalid_input",
                    "sizeBytes": 0,
                    "sha256": None,
                    "matches": [],
                    "durationMs": round((time.perf_counter() - item_t0) * 1000, 3),
                }
            )
            continue

        if len(data) == 0 or len(data) > MAX_BYTES:
            out_results.append(
                {
                    "id": item_id,
                    "status": "unknown",
                    "reason": "size_limit_exceeded" if len(data) > MAX_BYTES else "empty_input",
                    "sizeBytes": len(data),
                    "sha256": None,
                    "matches": [],
                    "durationMs": round((time.perf_counter() - item_t0) * 1000, 3),
                }
            )
            continue

        sha256 = hashlib.sha256(data).hexdigest()
        try:
            scanner = yara_x.Scanner(rules)
            scanner.set_timeout(BATCH_ITEM_TIMEOUT_SEC)
            res = scanner.scan(data)
            matches = _extract_matches(res)
            out_results.append(
                {
                    "id": item_id,
                    "status": "match" if matches else "no_match",
                    "sizeBytes": len(data),
                    "sha256": sha256,
                    "matches": matches,
                    "durationMs": round((time.perf_counter() - item_t0) * 1000, 3),
                }
            )
        except Exception:
            out_results.append(
                {
                    "id": item_id,
                    "status": "unknown",
                    "reason": "scan_error",
                    "sizeBytes": len(data),
                    "sha256": sha256,
                    "matches": [],
                    "durationMs": round((time.perf_counter() - item_t0) * 1000, 3),
                }
            )

    return {
        "engine": "yara-x",
        "mode": "batch",
        "status": "ok",
        "rulesLoaded": len(rule_files),
        "compileMs": compile_ms,
        "results": out_results,
    }


def main() -> None:
    if "--batch" in sys.argv[1:]:
        raw = sys.stdin.buffer.read(BATCH_MAX_TOTAL_BYTES + 1)
        if len(raw) > BATCH_MAX_TOTAL_BYTES:
            sys.stdout.write(
                json.dumps(
                    {
                        "engine": "yara-x",
                        "mode": "batch",
                        "status": "unknown",
                        "reason": "batch_size_limit_exceeded",
                        "results": [],
                    },
                    ensure_ascii=False,
                )
            )
            return
        lines = raw.decode("utf-8", errors="replace").splitlines()
        sys.stdout.write(json.dumps(scan_batch(lines), ensure_ascii=False))
        return

    payload = sys.stdin.buffer.read(MAX_BYTES + 1)
    result = scan_bytes(payload)
    sys.stdout.write(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
