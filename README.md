# CODE-ATELIER — Playground & Snippet Studio

Zero-subscription, offline-first code playground running 100% in the client
sandbox: multi-tab HTML/CSS/JS editing with live preview, Python 3.12 via
Pyodide WASM (with an honest offline simulator fallback), an empirical Big-O
profiler, a ReDoS catastrophic-backtracking inspector, a WebGL2 GLSL studio,
and zero-server share packs.

- **Package:** `com.codeatelier.app` · **Version:** `1.0.0-build.65`
- **Stack:** Svelte 5 (runes) · pure ES2024 JS · Python 3.12 · Kotlin
  (Capacitor 6) · GLSL · CSS — **0.0% TypeScript** (enforced by CI)

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

## Verify

```bash
node verify-no-ts.js                 # zero-TypeScript audit
python3 backend/test_parity.py       # Python parity harness
node test_js_parity.js               # ES2024 mirror parity harness
npm run build                        # production build (runs TS audit first)
npm run test:parity                  # both parity harnesses
```

## Features

| Area | Details |
|---|---|
| Editor | HTML/CSS/JS/Python tabs, line numbers, Tab key, Ctrl+Enter to run, bundled templates (Neon Cyber-Grid, ReDoS Lab, Big-O Lab), debounced autosave to IndexedDB |
| Sandbox | Live iframe preview with postMessage console interceptor (logs, errors, unhandled rejections) |
| Python | Pyodide 0.26.2 (Python 3.12 WASM) when online; pure-JS AST simulator labelled `SIMULATOR ACTIVE` when offline |
| Big-O profiler | Wall-clock benchmarks across input scales; OLS R² fit over O(1), O(log N), O(N), O(N log N), O(N²), O(2^N); bubble/merge/linear/binary/naive-Fibonacci harnesses |
| ReDoS inspector | Precise nested-quantifier parser + dynamic pathological probes with a 45 ms fuse; exploit/fix presets and a live stall demo |
| GLSL studio | WebGL2 raymarched glass polyhedron (`src/lib/shaders/syntax_fluid.glsl`), editable fragment shader, mouse uniforms |
| Share packs | `CODE-ATELIER://v1:` Base64URL (gzip) URIs + `#pack=` deep links; export/import modal; native Android share via Capacitor bridge |
| Vault | IndexedDB (`code_atelier_db`) — snippets, revisions, collections, benchmark_runs, share_packs |
| APK | Bootstrap installer generator in-browser; full native build via CI workflow |
| Gatekeeper | Live probes for WebGL2, Web Workers, Clipboard, Wake Lock |

## Android build (CI)

`.github/workflows/build-and-bundle-apk.yml` runs the zero-TS gate, parity
harness, web build, Capacitor sync, and Gradle release build, uploading the
APK as a workflow artifact. Locally: `npx cap sync android && cd android &&
./gradlew assembleRelease`.

## Mathematical parity

`backend/snippet_engine.py` (reference) and
`src/lib/services/SnippetEngineMirror.js` (browser) implement identical
ReDoS detection and Big-O OLS regression. Both are asserted against
`backend/golden_vectors.json` in CI and in the in-app Admin parity board.
