"""
CODE-ATELIER Mathematical Parity Harness (Python 3.12)
Asserts the reference engine against golden_vectors.json.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from snippet_engine import SnippetEngine


def main() -> int:
    vectors_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "golden_vectors.json")
    with open(vectors_path, "r", encoding="utf-8") as fh:
        vectors = json.load(fh)

    failures = 0

    print("[PARITY] ReDoS golden vectors...")
    for case in vectors["redos_test_cases"]:
        result = SnippetEngine.detect_redos_vulnerabilities(case["pattern"])
        ok = (
            result["is_vulnerable"] == case["expected_vulnerable"]
            and result["severity"] == case["expected_severity"]
        )
        status = "PASS" if ok else "FAIL"
        print(f"  [{status}] pattern={case['pattern']!r} "
              f"vulnerable={result['is_vulnerable']} severity={result['severity']}")
        if not ok:
            failures += 1

    print("[PARITY] Big-O golden vectors...")
    for case in vectors["big_o_test_cases"]:
        result = SnippetEngine.fit_big_o_complexity(case["points"])
        ok = result["predicted_complexity"] == case["expected_model"]
        status = "PASS" if ok else "FAIL"
        print(f"  [{status}] expected={case['expected_model']} "
              f"predicted={result['predicted_complexity']} r2={result['r_squared']}")
        if not ok:
            failures += 1

    # Checksum determinism spot-check.
    checksum_a = SnippetEngine.generate_snippet_checksum({"b.js": "2", "a.js": "1"})
    checksum_b = SnippetEngine.generate_snippet_checksum({"a.js": "1", "b.js": "2"})
    if checksum_a == checksum_b and len(checksum_a) == 64:
        print("  [PASS] checksum determinism (key-order independent SHA-256)")
    else:
        print("  [FAIL] checksum determinism")
        failures += 1

    if failures:
        print(f"[PARITY FAILED] {failures} assertion(s) failed.")
        return 1

    print("[PARITY PASSED] All golden vectors (ReDoS & Big-O) matched.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
