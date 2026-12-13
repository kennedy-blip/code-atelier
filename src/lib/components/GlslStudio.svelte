<script>
  import { onMount } from 'svelte';
  import { atelier } from '../stores/atelierStore.js';
  import fragSource from '../shaders/syntax_fluid.glsl?raw';

  const VERT_SRC = `#version 300 es
layout(location = 0) in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

  let canvasEl;
  let gl = null;
  let program = null;
  let rafId = 0;
  let startTime = performance.now();
  let mouse = { x: 0.5, y: 0.5 };

  let frag = $state(fragSource);
  let compileError = $state('');
  let isRunning = $state(false);
  let fps = $state(0);

  function adaptShader(src) {
    // The bundled .glsl is written in WebGL1 style (gl_FragColor); adapt to
    // WebGL2 GLSL ES 3.0 so the canonical source stays untouched.
    let out = src;
    if (!out.includes('#version')) {
      out = '#version 300 es\nout vec4 outColor;\n' + out;
    }
    out = out.replaceAll('gl_FragColor', 'outColor');
    return out;
  }

  function compileShader(type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(log || 'Shader compilation failed');
    }
    return shader;
  }

  function buildProgram() {
    compileError = '';
    try {
      const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl.FRAGMENT_SHADER, adaptShader(frag));
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || 'Program link failed');
      }
      if (program) gl.deleteProgram(program);
      program = prog;
      atelier.addLog('system', '[GLSL] Fragment shader compiled (WebGL2).');
      return true;
    } catch (err) {
      compileError = err.message;
      atelier.addLog('error', '[GLSL] ' + err.message);
      return false;
    }
  }

  function frame(now) {
    if (!gl || !program) return;
    const w = canvasEl.width;
    const h = canvasEl.height;
    gl.viewport(0, 0, w, h);
    gl.useProgram(program);

    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const mouseLoc = gl.getUniformLocation(program, 'u_mouse');
    if (resLoc) gl.uniform2f(resLoc, w, h);
    if (timeLoc) gl.uniform1f(timeLoc, (now - startTime) / 1000);
    if (mouseLoc) gl.uniform2f(mouseLoc, mouse.x, mouse.y);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (!gl) return;
    if (!program && !buildProgram()) return;
    isRunning = true;
    startTime = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    isRunning = false;
    cancelAnimationFrame(rafId);
  }

  function resizeCanvas() {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasEl.width = Math.max(2, Math.floor(rect.width * dpr));
    canvasEl.height = Math.max(2, Math.floor(rect.height * dpr));
  }

  function onMouseMove(e) {
    const rect = canvasEl.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) / rect.width;
    mouse.y = 1 - (e.clientY - rect.top) / rect.height;
  }

  onMount(() => {
    gl = canvasEl.getContext('webgl2', { antialias: true });
    if (!gl) {
      compileError = 'WebGL2 is not available in this browser.';
      return;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    start();

    return () => {
      stop();
      window.removeEventListener('resize', resizeCanvas);
      if (program) gl.deleteProgram(program);
    };
  });
</script>

<div class="glsl-card">
  <div class="card-header">
    <h3>GLSL Raymarch Studio</h3>
    <p>WebGL2 fragment shader — raymarched glass polyhedron with Fresnel reflections. Move your cursor over the canvas.</p>
  </div>

  <div class="glsl-layout">
    <div class="canvas-pane">
      <canvas bind:this={canvasEl} class="glsl-canvas" onmousemove={onMouseMove}></canvas>
      <div class="canvas-controls">
        <button class="ctrl-btn" onclick={start} disabled={isRunning}>▶ Run</button>
        <button class="ctrl-btn" onclick={stop} disabled={!isRunning}>■ Stop</button>
        <button class="ctrl-btn" onclick={() => { frag = fragSource; buildProgram(); }}>Reset Shader</button>
        <span class="status-pill {isRunning ? 'on' : 'off'}">{isRunning ? 'RENDERING' : 'IDLE'}</span>
      </div>
      {#if compileError}
        <div class="error-box">{compileError}</div>
      {/if}
    </div>

    <div class="editor-pane">
      <label class="field-label" for="glsl-src">Fragment Shader (GLSL ES 3.0)</label>
      <textarea id="glsl-src" class="shader-area" bind:value={frag} spellcheck="false"></textarea>
      <button class="compile-btn" onclick={buildProgram}>Compile &amp; Link</button>
    </div>
  </div>
</div>

<style>
  .glsl-card {
    height: 100%;
    overflow-y: auto;
    padding: 24px;
    background: rgba(13, 17, 23, 0.95);
    color: #e6edf3;
  }

  .card-header h3 {
    margin: 0 0 6px 0;
    font-size: 18px;
    color: #bc8cff;
  }
  .card-header p {
    margin: 0 0 20px 0;
    font-size: 13px;
    opacity: 0.6;
  }

  .glsl-layout {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 16px;
  }

  .canvas-pane {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .glsl-canvas {
    width: 100%;
    aspect-ratio: 16 / 10;
    background: #000;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 10px;
    display: block;
  }

  .canvas-controls {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ctrl-btn {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #fff;
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .ctrl-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .status-pill {
    margin-left: auto;
    font-family: 'Fira Code', monospace;
    font-size: 10px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 10px;
  }
  .status-pill.on { background: rgba(46, 160, 67, 0.2); color: #3fb950; }
  .status-pill.off { background: rgba(255, 255, 255, 0.08); color: #8b949e; }

  .error-box {
    background: rgba(218, 54, 51, 0.15);
    border: 1px solid #da3633;
    color: #ff7b72;
    font-family: 'Fira Code', monospace;
    font-size: 11px;
    padding: 10px;
    border-radius: 8px;
    white-space: pre-wrap;
  }

  .editor-pane {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .field-label {
    font-size: 11px;
    font-weight: 600;
    opacity: 0.7;
  }

  .shader-area {
    flex: 1;
    min-height: 320px;
    background: rgba(0, 0, 0, 0.4);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    color: #f0f6fc;
    font-family: 'Fira Code', monospace;
    font-size: 11px;
    line-height: 1.5;
    padding: 12px;
    resize: vertical;
  }

  .compile-btn {
    background: #8957e5;
    border: none;
    color: #fff;
    padding: 8px 16px;
    border-radius: 8px;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
  }

  @media (max-width: 900px) {
    .glsl-layout { grid-template-columns: 1fr; }
  }
</style>
