/**
 * CODE-ATELIER Mathematical Parity Harness (ES2024 / Node)
 * Asserts the browser mirror engine against backend/golden_vectors.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  detectRedosVulnerabilities,
  fitBigOComplexity,
  generateSnippetChecksum
} from './src/lib/services/SnippetEngineMirror.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const vectorsPath = path.join(__dirname, 'backend', 'golden_vectors.json');
const vectors = JSON.parse(fs.readFileSync(vectorsPath, 'utf-8'));

let failures = 0;

console.log('[PARITY] ReDoS golden vectors (ES2024 mirror)...');
for (const testCase of vectors.redos_test_cases) {
  const result = detectRedosVulnerabilities(testCase.pattern);
  const ok =
    result.is_vulnerable === testCase.expected_vulnerable &&
    result.severity === testCase.expected_severity;
  console.log(
    `  [${ok ? 'PASS' : 'FAIL'}] pattern=${JSON.stringify(testCase.pattern)} ` +
    `vulnerable=${result.is_vulnerable} severity=${result.severity}`
  );
  if (!ok) failures++;
}

console.log('[PARITY] Big-O golden vectors (ES2024 mirror)...');
for (const testCase of vectors.big_o_test_cases) {
  const result = fitBigOComplexity(testCase.points);
  const ok = result.predicted_complexity === testCase.expected_model;
  console.log(
    `  [${ok ? 'PASS' : 'FAIL'}] expected=${testCase.expected_model} ` +
    `predicted=${result.predicted_complexity} r2=${result.r_squared}`
  );
  if (!ok) failures++;
}

// Checksum determinism spot-check.
const checksumA = await generateSnippetChecksum({ 'b.js': '2', 'a.js': '1' });
const checksumB = await generateSnippetChecksum({ 'a.js': '1', 'b.js': '2' });
if (checksumA === checksumB && checksumA.length === 64) {
  console.log('  [PASS] checksum determinism (key-order independent SHA-256)');
} else {
  console.log('  [FAIL] checksum determinism');
  failures++;
}

if (failures > 0) {
  console.log(`[PARITY FAILED] ${failures} assertion(s) failed.`);
  process.exit(1);
}

console.log('[PARITY PASSED] All golden vectors (ReDoS & Big-O) matched.');
