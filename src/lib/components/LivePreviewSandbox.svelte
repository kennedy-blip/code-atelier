<script>
  import { atelier } from '../stores/atelierStore.js';
  import { buildSandboxHtml } from '../services/ConsoleInterceptor.js';
  import { onMount } from 'svelte';

  let { fullScreen = false } = $props();

  let iframeElement;
  let compiledSrcDoc = $state('');

  function compilePreview() {
    compiledSrcDoc = buildSandboxHtml(
      atelier.currentSnippet.html,
      atelier.currentSnippet.css,
      atelier.currentSnippet.js
    );
  }

  // Reactive auto-recompile
  $effect(() => {
    atelier.currentSnippet.html;
    atelier.currentSnippet.css;
    atelier.currentSnippet.js;
    compilePreview();
  });

  onMount(() => {
    const messageHandler = (event) => {
      if (event.data && event.data.source === 'CODE_ATELIER_FRAME') {
        const { type, payload } = event.data;
        atelier.addLog(type, payload.join(' '));
      }
    };
    window.addEventListener('message', messageHandler);
    compilePreview();
    return () => window.removeEventListener('message', messageHandler);
  });
</script>

<div class="sandbox-container {fullScreen ? 'is-fullscreen' : ''}">
  <div class="sandbox-bar">
    <div class="url-pill">
      <span class="status-dot"></span>
      <span class="url-text">sandbox://code-atelier.local/frame</span>
    </div>
    <button class="reload-btn" onclick={compilePreview} title="Reload Sandbox">
      ↻ Run
    </button>
  </div>

  <div class="iframe-surface">
    <iframe
      bind:this={iframeElement}
      srcdoc={compiledSrcDoc}
      sandbox="allow-scripts allow-modals"
      title="Atelier Sandbox"
      class="preview-iframe"
    ></iframe>
  </div>
</div>

<style>
  .sandbox-container {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: #000;
  }

  .sandbox-bar {
    height: 38px;
    background: rgba(13, 17, 23, 0.9);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 12px;
  }

  .url-pill {
    background: rgba(255, 255, 255, 0.06);
    border-radius: 20px;
    padding: 3px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .status-dot {
    width: 6px;
    height: 6px;
    background: #3fb950;
    border-radius: 50%;
  }

  .url-text {
    font-size: 11px;
    font-family: 'Fira Code', monospace;
    opacity: 0.7;
  }

  .reload-btn {
    background: rgba(255, 255, 255, 0.08);
    border: none;
    color: #fff;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }

  .iframe-surface {
    flex: 1;
    position: relative;
    background: #fff;
  }

  .preview-iframe {
    width: 100%;
    height: 100%;
    border: none;
    display: block;
  }
</style>
