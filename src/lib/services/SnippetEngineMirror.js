/**
 * CODE-ATELIER Snippet Engine (Pure ES2024 Parity Implementation)
 * Bit-identical mathematical mirror to backend/snippet_engine.py.
 */

export const CANDIDATE_MODELS = [
  'O(1)',
  'O(log N)',
  'O(N)',
  'O(N log N)',
  'O(N^2)',
  'O(2^N)'
];

/**
 * Precise nested-quantifier detector (mirrors Python `_has_nested_quantifier`).
 * @param {string} patternStr
 * @returns {boolean}
 */
function hasNestedQuantifier(patternStr) {
  const n = patternStr.length;
  let i = 0;
  while (i < n) {
    if (patternStr[i] !== '(') { i++; continue; }
    if (i > 0 && patternStr[i - 1] === '\\') { i++; continue; }
    // Find matching close paren (escape + char-class aware).
    let depth = 0;
    let j = i;
    let inClass = false;
    while (j < n) {
      const c = patternStr[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (!inClass) {
        if (c === '(') depth++;
        else if (c === ')') { depth--; if (depth === 0) break; }
      }
      j++;
    }
    if (j >= n) break;
    const nxt = j + 1 < n ? patternStr[j + 1] : '';
    if (nxt !== '+' && nxt !== '*') { i = j + 1; continue; }
    const content = patternStr.slice(i + 1, j);
    // Rule A: alternation with a quantified branch.
    if (content.includes('|')) {
      const branches = content.split('|');
      if (branches.some(b => /[+*]$/.test(b))) return true;
      i = j + 1;
      continue;
    }
    // Rule B: greedy dot-star / dot-plus inside a repeated group.
    if (content.includes('.*') || content.includes('.+')) return true;
    // Rule C: single quantified atom as the whole group body.
    const m = content.match(/^(.*)([+*])$/);
    if (m) {
      const atom = m[1];
      const isSingleAtom =
        atom.length === 1 ||
        (atom.length === 2 && atom[0] === '\\') ||
        (atom.startsWith('[') && atom.endsWith(']'));
      if (isSingleAtom) return true;
    }
    // Rule D: two quantified atoms of the same base char, e.g. (x+x+)+ —
    // the split point between them is ambiguous, hence exponential.
    const m2 = content.match(/^(.+?)[+*](.+?)[+*]$/);
    if (m2 && m2[1] === m2[2]) return true;
    i = j + 1;
  }
  return false;
}

/**
 * Evaluates regex patterns for catastrophic ReDoS vulnerabilities.
 * @param {string} patternStr
 * @returns {object}
 */
export function detectRedosVulnerabilities(patternStr) {
  const warnings = [];
  let isVulnerable = false;
  let severity = 'LOW';

  // Check 1: Nested quantifiers
  if (hasNestedQuantifier(patternStr)) {
    isVulnerable = true;
    severity = 'CRITICAL';
    warnings.push('Nested quantifier detected: exponential O(2^N) backtracking potential.');
  }

  // Check 2: Overlapping disjunction repeats
  const overlapRe = /\(([^|()]+)\|(\1)\)[+*]/;
  if (overlapRe.test(patternStr)) {
    isVulnerable = true;
    severity = 'HIGH';
    warnings.push('Identical overlapping disjunction in repetition detected.');
  }

  // NOTE: run-lengths capped at 22 (spec draft used 25) to keep the probe
  // under ~400ms while still blowing the 45ms fuse. Mirrors Python engine.
  const pathologicalPayloads = [
    'a'.repeat(22) + '!',
    ' '.repeat(30) + '@',
    '1'.repeat(28) + 'x',
    'a'.repeat(20) + 'b'.repeat(20) + 'c'
  ];

  const testedRuns = [];
  try {
    const compiled = new RegExp(patternStr);
    for (const payload of pathologicalPayloads) {
      const tStart = performance.now();
      const matched = compiled.test(payload);
      const elapsedMs = performance.now() - tStart;

      testedRuns.push({
        payload_preview: payload.slice(0, 12) + '...',
        payload_length: payload.length,
        elapsed_ms: Number(elapsedMs.toFixed(3)),
        matched
      });

      if (elapsedMs > 45.0) {
        isVulnerable = true;
        severity = 'CRITICAL';
        warnings.push(`Dynamic probe exceeded safe threshold: ${elapsedMs.toFixed(2)}ms on length ${payload.length}.`);
      }
    }
  } catch (err) {
    warnings.push(`Regex compiler error: ${err.message}`);
  }

  return {
    pattern: patternStr,
    is_vulnerable: isVulnerable,
    severity: isVulnerable ? severity : 'CLEAN',
    warnings,
    probe_runs: testedRuns
  };
}

/**
 * Calculates Pearson OLS R^2 against the 6 computational complexity candidates.
 * @param {Array<{n: number, time_ms: number}>} dataPoints
 * @returns {object}
 */
export function fitBigOComplexity(dataPoints) {
  if (!dataPoints || dataPoints.length < 3) {
    return { predicted_complexity: 'O(N)', r_squared: 0.0, reason: 'Insufficient points for curve fitting' };
  }

  const ns = dataPoints.map(p => Number(p.n));
  const ts = dataPoints.map(p => Math.max(1e-9, Number(p.time_ms)));

  let bestModel = 'O(N)';
  let bestR2 = -Infinity;
  const modelScores = {};

  // Near-constant timings are O(1) by definition: a constant model has zero
  // variance in X-space, so OLS R^2 is undefined (0.0). Detect the flat regime
  // via coefficient of variation and score O(1) as perfect. Mirrors Python.
  const meanT = ts.reduce((a, b) => a + b, 0) / ts.length;
  const varT = ts.reduce((sum, t) => sum + Math.pow(t - meanT, 2), 0) / ts.length;
  const cv = meanT > 0 ? Math.sqrt(varT) / meanT : 0.0;
  const isFlat = cv < 0.35;

  for (const model of CANDIDATE_MODELS) {
    if (model === 'O(1)' && isFlat) {
      modelScores[model] = 1.0;
      if (1.0 > bestR2) { bestR2 = 1.0; bestModel = model; }
      continue;
    }

    const xPrime = ns.map(n => {
      if (model === 'O(1)') return 1.0;
      if (model === 'O(log N)') return n > 0 ? Math.log2(n) : 0.0;
      if (model === 'O(N)') return n;
      if (model === 'O(N log N)') return n > 0 ? n * Math.log2(n) : 0.0;
      if (model === 'O(N^2)') return n * n;
      if (model === 'O(2^N)') return Math.pow(2, Math.min(n, 40));
      return n;
    });

    const r2 = calculateRSquared(xPrime, ts);
    modelScores[model] = Number(r2.toFixed(4));

    if (r2 > bestR2) {
      bestR2 = r2;
      bestModel = model;
    }
  }

  return {
    predicted_complexity: bestModel,
    r_squared: Number(bestR2.toFixed(4)),
    model_fits: modelScores,
    data_count: dataPoints.length
  };
}

function calculateRSquared(x, y) {
  const n = x.length;
  if (n === 0) return 0.0;

  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  const ssTot = y.reduce((sum, yi) => sum + Math.pow(yi - meanY, 2), 0);
  if (ssTot === 0.0) return 1.0;

  let ssXy = 0.0;
  let ssXx = 0.0;
  for (let i = 0; i < n; i++) {
    ssXy += (x[i] - meanX) * (y[i] - meanY);
    ssXx += Math.pow(x[i] - meanX, 2);
  }

  if (ssXx === 0.0) return 0.0;

  const slope = ssXy / ssXx;
  const intercept = meanY - slope * meanX;

  let ssRes = 0.0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * x[i];
    ssRes += Math.pow(y[i] - pred, 2);
  }

  const r2 = 1.0 - (ssRes / ssTot);
  return Math.max(-1.0, Math.min(1.0, r2));
}

/**
 * Deterministic SHA-256 for browser client.
 * @param {object} files
 * @returns {Promise<string>}
 */
export async function generateSnippetChecksum(files) {
  const sortedKeys = Object.keys(files).sort();
  const sortedObj = {};
  for (const k of sortedKeys) {
    sortedObj[k] = files[k];
  }
  const canonicalStr = JSON.stringify(sortedObj);
  const msgUint8 = new TextEncoder().encode(canonicalStr);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
