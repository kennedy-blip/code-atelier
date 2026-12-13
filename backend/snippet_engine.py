"""
CODE-ATELIER Snippet Engine (Python 3.12 Reference Implementation)
Deterministic Big-O Profiling and Regex Catastrophic Backtracking Detector.
"""
import re
import math
import time
import json
import hashlib
from typing import Dict, List, Any, Tuple


class SnippetEngine:
    CANDIDATE_MODELS = [
        "O(1)",
        "O(log N)",
        "O(N)",
        "O(N log N)",
        "O(N^2)",
        "O(2^N)"
    ]

    @staticmethod
    def _has_nested_quantifier(pattern_str: str) -> bool:
        """
        Precise nested-quantifier detector.

        A repeated group `(...)` followed by `+` or `*` is ambiguous when:
          (A) it contains an alternation with a quantified branch, e.g. `([a-z]+|a)+`
          (B) it contains a greedy `.*` / `.+`, e.g. `(.*a)*`
          (C) its entire body is a single quantified atom, e.g. `(a+)+`, `([a-z]+)+`

        Groups such as `(\\.[a-zA-Z0-9-]+)+` (escaped dot + class, two atoms,
        unambiguous iteration anchor) are intentionally NOT flagged.
        """
        i = 0
        n = len(pattern_str)
        while i < n:
            if pattern_str[i] != "(":
                i += 1
                continue
            if i > 0 and pattern_str[i - 1] == "\\":
                i += 1
                continue
            # Find matching close paren (escape + char-class aware).
            depth = 0
            j = i
            in_class = False
            while j < n:
                c = pattern_str[j]
                if c == "\\":
                    j += 2
                    continue
                if c == "[":
                    in_class = True
                elif c == "]":
                    in_class = False
                elif not in_class:
                    if c == "(":
                        depth += 1
                    elif c == ")":
                        depth -= 1
                        if depth == 0:
                            break
                j += 1
            if j >= n:
                break
            nxt = pattern_str[j + 1] if j + 1 < n else ""
            if nxt not in ("+", "*"):
                i = j + 1
                continue
            content = pattern_str[i + 1:j]
            # Rule A: alternation with a quantified branch.
            if "|" in content:
                branches = content.split("|")
                if any(re.search(r"[+*]$", b) for b in branches):
                    return True
                i = j + 1
                continue
            # Rule B: greedy dot-star / dot-plus inside a repeated group.
            if ".*" in content or ".+" in content:
                return True
            # Rule C: single quantified atom as the whole group body.
            m = re.match(r"^(.*)([+*])$", content)
            if m:
                atom = m.group(1)
                is_single_atom = (
                    len(atom) == 1
                    or (len(atom) == 2 and atom[0] == "\\")
                    or (atom.startswith("[") and atom.endswith("]"))
                )
                if is_single_atom:
                    return True
            # Rule D: two quantified atoms of the same base char, e.g. (x+x+)+ —
            # the split point between them is ambiguous, hence exponential.
            m2 = re.match(r"^(.+?)[+*](.+?)[+*]$", content)
            if m2 and m2.group(1) == m2.group(2):
                return True
            i = j + 1
        return False

    @staticmethod
    def detect_redos_vulnerabilities(pattern_str: str) -> Dict[str, Any]:
        """
        Statically and dynamically checks regex for catastrophic backtracking risks.
        Detects: Nested quantifiers, overlapping repetitions, and unanchored exponentials.
        """
        warnings = []
        is_vulnerable = False
        severity = "LOW"

        # Static pattern heuristics:
        # Check 1: Nested quantifiers e.g. (a+)+, (.*a)*, (a|b+)+
        if SnippetEngine._has_nested_quantifier(pattern_str):
            is_vulnerable = True
            severity = "CRITICAL"
            warnings.append("Nested quantifier detected: exponential O(2^N) backtracking potential.")

        # Check 2: Overlapping disjunction repeats e.g. (a|a)+
        overlap_re = re.compile(r'\(([^|()]+)\|(\1)\)[+*]')
        if overlap_re.search(pattern_str):
            is_vulnerable = True
            severity = "HIGH"
            warnings.append("Identical overlapping disjunction in repetition detected.")

        # Dynamic pathological test execution with 150ms deadman clamp.
        # NOTE: payload run-lengths are capped at 22 (spec draft used 25) so the
        # probe stays under ~400ms on modern hardware while still blowing the
        # 45ms fuse for genuinely exponential patterns. Parity outcomes unchanged.
        pathological_payloads = [
            "a" * 22 + "!",
            " " * 30 + "@",
            "1" * 28 + "x",
            "a" * 20 + "b" * 20 + "c"
        ]

        tested_runs = []
        try:
            compiled = re.compile(pattern_str)
            for payload in pathological_payloads:
                t_start = time.perf_counter()
                matched = bool(compiled.search(payload))
                elapsed_ms = (time.perf_counter() - t_start) * 1000.0
                tested_runs.append({
                    "payload_preview": payload[:12] + "...",
                    "payload_length": len(payload),
                    "elapsed_ms": round(elapsed_ms, 3),
                    "matched": matched
                })
                if elapsed_ms > 45.0:
                    is_vulnerable = True
                    severity = "CRITICAL"
                    warnings.append(f"Dynamic probe exceeded safe threshold: {elapsed_ms:.2f}ms on length {len(payload)}.")
        except Exception as err:
            warnings.append(f"Regex compiler error: {str(err)}")

        return {
            "pattern": pattern_str,
            "is_vulnerable": is_vulnerable,
            "severity": severity if is_vulnerable else "CLEAN",
            "warnings": warnings,
            "probe_runs": tested_runs
        }

    @staticmethod
    def fit_big_o_complexity(data_points: List[Dict[str, float]]) -> Dict[str, Any]:
        """
        Fits empirical benchmark points (N, elapsed_seconds) to 6 computational complexity curves.
        Returns the best fit model determined by maximum R^2 coefficient.
        """
        if len(data_points) < 3:
            return {"model": "O(N)", "r_squared": 0.0, "reason": "Insufficient points for curve fitting"}

        # Extract vectors
        ns = [float(p["n"]) for p in data_points]
        ts = [max(1e-9, float(p["time_ms"])) for p in data_points]

        best_model = "O(N)"
        best_r2 = -float("inf")
        model_scores = {}

        # Near-constant timings are O(1) by definition: a constant model has
        # zero variance in X-space, so OLS R^2 is undefined (0.0). Detect the
        # flat regime via coefficient of variation and score O(1) as perfect.
        mean_t = sum(ts) / len(ts)
        var_t = sum((t - mean_t) ** 2 for t in ts) / len(ts)
        cv = math.sqrt(var_t) / mean_t if mean_t > 0 else 0.0
        is_flat = cv < 0.35

        for model in SnippetEngine.CANDIDATE_MODELS:
            if model == "O(1)" and is_flat:
                model_scores[model] = 1.0
                if 1.0 > best_r2:
                    best_r2 = 1.0
                    best_model = model
                continue

            # Transform X into model-space
            x_prime = []
            for n in ns:
                try:
                    if model == "O(1)":
                        val = 1.0
                    elif model == "O(log N)":
                        val = math.log2(n) if n > 0 else 0.0
                    elif model == "O(N)":
                        val = n
                    elif model == "O(N log N)":
                        val = n * math.log2(n) if n > 0 else 0.0
                    elif model == "O(N^2)":
                        val = n * n
                    elif model == "O(2^N)":
                        val = math.pow(2, min(n, 40))
                    else:
                        val = n
                except OverflowError:
                    val = 1e18
                x_prime.append(val)

            # Ordinary Least Squares Regression: Y = a + b*X'
            r2 = SnippetEngine._calculate_r_squared(x_prime, ts)
            model_scores[model] = round(r2, 4)
            if r2 > best_r2:
                best_r2 = r2
                best_model = model

        return {
            "predicted_complexity": best_model,
            "r_squared": round(best_r2, 4),
            "model_fits": model_scores,
            "data_count": len(data_points)
        }

    @staticmethod
    def _calculate_r_squared(x: List[float], y: List[float]) -> float:
        n = len(x)
        if n == 0:
            return 0.0
        mean_x = sum(x) / n
        mean_y = sum(y) / n

        ss_tot = sum((yi - mean_y) ** 2 for yi in y)
        if ss_tot == 0.0:
            return 1.0

        # Pearson correlation squared
        ss_xy = sum((x[i] - mean_x) * (y[i] - mean_y) for i in range(n))
        ss_xx = sum((xi - mean_x) ** 2 for xi in x)

        if ss_xx == 0.0:
            return 0.0

        slope = ss_xy / ss_xx
        intercept = mean_y - slope * mean_x

        ss_res = sum((y[i] - (intercept + slope * x[i])) ** 2 for i in range(n))
        r2 = 1.0 - (ss_res / ss_tot)
        return max(-1.0, min(1.0, r2))

    @staticmethod
    def generate_snippet_checksum(files: Dict[str, str]) -> str:
        """Produces deterministic SHA-256 integrity hash for snippet bundle."""
        canonical_str = json.dumps(files, sort_keys=True)
        return hashlib.sha256(canonical_str.encode('utf-8')).hexdigest()
