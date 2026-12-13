/**
 * CODE-ATELIER Global State (Svelte 5 Runes Pattern)
 * NOTE: lives in a `.svelte.js` module so the `$state` rune is compiled.
 * `atelierStore.js` re-exports this module for the spec import path.
 */

export const BUNDLED_TEMPLATES = {
  neon_canvas: {
    id: 'neon_canvas',
    title: 'Neon Cyber-Grid Canvas',
    language: 'web',
    html: `<canvas id="canvas"></canvas>`,
    css: `body { margin: 0; overflow: hidden; background: #06090e; }
canvas { display: block; width: 100vw; height: 100vh; }`,
    js: `const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
let w, h, t = 0;
function resize() {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function draw() {
  ctx.fillStyle = 'rgba(6, 9, 14, 0.2)';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#00f2fe';
  ctx.lineWidth = 1.5;

  const cols = 28;
  const rows = 16;
  const spacingX = w / cols;
  const spacingY = h / rows;

  for (let y = 0; y < rows; y++) {
    ctx.beginPath();
    for (let x = 0; x < cols; x++) {
      const wave = Math.sin(x * 0.3 + t) * Math.cos(y * 0.3 + t) * 24;
      const px = x * spacingX;
      const py = y * spacingY + wave;
      if (x === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  t += 0.03;
  requestAnimationFrame(draw);
}
draw();
console.log('[Neon Grid] Simulation initialized at 60 FPS.');`
  },

  redos_lab: {
    id: 'redos_lab',
    title: 'ReDoS Catastrophic Backtracking Lab',
    language: 'regex',
    html: `<div style="font-family: monospace; padding: 20px; color: #f0f6fc;">
  <h2>ReDoS Vulnerability Inspector</h2>
  <p>Test regex patterns with pathological inputs without hanging your browser.</p>
</div>`,
    css: `body { background: #0d1117; }`,
    js: `// Open the ReDoS Inspector tab in CODE-ATELIER to test exponential backtracking!
console.info('[ReDoS Lab] Ready. Try auditing: (a+)+$ vs ^[a-z]+$');`
  },

  big_o_lab: {
    id: 'big_o_lab',
    title: 'Algorithmic Big-O Empirical Profiler',
    language: 'profiler',
    html: `<div style="font-family: monospace; padding: 20px; color: #58a6ff;">
  <h2>Empirical Complexity Analysis</h2>
  <p>Run micro-benchmarks across input sizes N to fit O(1), O(log N), O(N), O(N log N), O(N^2).</p>
</div>`,
    css: `body { background: #0d1117; }`,
    js: `console.log('[Big-O Profiler] Ready. Select Big-O Studio to benchmark custom algorithms.');`
  }
};

class AtelierStore {
  activeTab = $state('editor'); // 'editor' | 'sandbox' | 'profiler' | 'redos' | 'glsl' | 'admin' | 'apk'
  activeLangTab = $state('html'); // 'html' | 'css' | 'js' | 'py'
  previewMode = $state('desktop'); // 'desktop' | 'apk_preview'
  theme = $state('obsidian'); // 'obsidian' | 'daylight' | 'amber' | 'eco'
  rbacRole = $state('Admin'); // 'Standard' | 'Pro' | 'Admin'
  assistMode = $state('Professional'); // 'Guided' | 'Professional' | 'Algorithmic'

  currentSnippet = $state({
    id: 'snippet_default',
    title: 'Neon Cyber-Grid Canvas',
    html: BUNDLED_TEMPLATES.neon_canvas.html,
    css: BUNDLED_TEMPLATES.neon_canvas.css,
    js: BUNDLED_TEMPLATES.neon_canvas.js,
    py: `def monte_carlo_pi(n_samples=5000):
    import random
    inside = 0
    for _ in range(n_samples):
        x = random.random()
        y = random.random()
        if (x*x + y*y) <= 1.0:
            inside += 1
    return 4.0 * inside / n_samples

approx = monte_carlo_pi(8000)
print(f"Calculated Pi Approximation: {approx}")`
  });

  consoleLogs = $state([]);
  isIframeRunning = $state(true);

  setSnippet(templateKey) {
    if (BUNDLED_TEMPLATES[templateKey]) {
      const t = BUNDLED_TEMPLATES[templateKey];
      this.currentSnippet.html = t.html;
      this.currentSnippet.css = t.css;
      this.currentSnippet.js = t.js;
      this.currentSnippet.title = t.title;
      this.addLog('system', `Loaded template: ${t.title}`);
    }
  }

  addLog(type, text) {
    this.consoleLogs.push({
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      type,
      text: String(text),
      time: new Date().toLocaleTimeString()
    });
    if (this.consoleLogs.length > 200) {
      this.consoleLogs.shift();
    }
  }

  clearLogs() {
    this.consoleLogs = [];
  }
}

export const atelier = new AtelierStore();
