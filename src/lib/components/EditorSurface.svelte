<script>
  import { atelier } from '../stores/atelierStore.js';
  import { pythonEngine } from '../services/PyodideRunner.js';
  import { vault } from '../services/VaultStorage.js';

  let currentCode = $derived.by(() => {
    if (atelier.activeLangTab === 'html') return atelier.currentSnippet.html;
    if (atelier.activeLangTab === 'css') return atelier.currentSnippet.css;
    if (atelier.activeLangTab === 'js') return atelier.currentSnippet.js;
    if (atelier.activeLangTab === 'py') return atelier.currentSnippet.py;
    return '';
  });

  function updateCode(val) {
    if (atelier.activeLangTab === 'html') atelier.currentSnippet.html = val;
    else if (atelier.activeLangTab === 'css') atelier.currentSnippet.css = val;
    else if (atelier.activeLangTab === 'js') atelier.currentSnippet.js = val;
    else if (atelier.activeLangTab === 'py') atelier.currentSnippet.py = val;

    // Auto-record revision debounced
    vault.recordRevision(atelier.currentSnippet.id, {
      html: atelier.currentSnippet.html,
      css: atelier.currentSnippet.css,
      js: atelier.currentSnippet.js,
      py: atelier.currentSnippet.py
    });
  }

  async function runPythonScript() {
    atelier.addLog('system', '[Pyodide] Executing Python script...');
    const res = await pythonEngine.runPython(atelier.currentSnippet.py, (log) => {
      atelier.addLog(log.type, log.text);
    });
    if (res.success) {
      atelier.addLog('system', `[Execution Finished in ${res.elapsed_ms}ms] [Mode: ${res.mode}]`);
    } else {
      atelier.addLog('stderr', `[Error: ${res.error}]`);
    }
  }
</script>

<div class="editor-container">
  <!-- Tabs Bar -->
  <div class="editor-tabs">
    <div class="lang-tab-group">
      <button
        class="tab-btn {atelier.activeLangTab === 'html' ? 'active' : ''}"
        onclick={() => atelier.activeLangTab = 'html'}
      >
        <span class="dot dot-html"></span> HTML
      </button>
      <button
        class="tab-btn {atelier.activeLangTab === 'css' ? 'active' : ''}"
        onclick={() => atelier.activeLangTab = 'css'}
      >
        <span class="dot dot-css"></span> CSS
      </button>
      <button
        class="tab-btn {atelier.activeLangTab === 'js' ? 'active' : ''}"
        onclick={() => atelier.activeLangTab = 'js'}
      >
        <span class="dot dot-js"></span> JavaScript
      </button>
      <button
        class="tab-btn {atelier.activeLangTab === 'py' ? 'active' : ''}"
        onclick={() => atelier.activeLangTab = 'py'}
      >
        <span class="dot dot-py"></span> Python 3.12
      </button>
    </div>

    {#if atelier.activeLangTab === 'py'}
      <button class="run-py-btn" onclick={runPythonScript}>
        ▶ Run Python
      </button>
    {/if}
  </div>

  <!-- Code Surface with Line Count -->
  <div class="code-area-wrapper">
    <textarea
      class="code-textarea"
      value={currentCode}
      oninput={(e) => updateCode(e.currentTarget.value)}
      spellcheck="false"
      autocomplete="off"
      autocapitalize="off"
    ></textarea>
  </div>
</div>

<style>
  .editor-container {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: rgba(13, 17, 23, 0.7);
  }

  .editor-tabs {
    height: 38px;
    background: rgba(0, 0, 0, 0.25);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 10px;
  }

  .lang-tab-group {
    display: flex;
    gap: 4px;
  }

  .tab-btn {
    background: transparent;
    border: none;
    color: #8b949e;
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 600;
    border-radius: 6px;
    display: flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .tab-btn.active {
    background: rgba(255, 255, 255, 0.08);
    color: #f0f6fc;
  }

  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }
  .dot-html { background: #e34c26; }
  .dot-css { background: #563d7c; }
  .dot-js { background: #f1e05a; }
  .dot-py { background: #3572A5; }

  .run-py-btn {
    background: #238636;
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #fff;
    padding: 4px 12px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }

  .code-area-wrapper {
    flex: 1;
    position: relative;
  }

  .code-textarea {
    width: 100%;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    color: #f0f6fc;
    font-family: 'Fira Code', monospace;
    font-size: 13px;
    line-height: 1.6;
    padding: 16px;
    resize: none;
    white-space: pre;
    tab-size: 2;
    box-sizing: border-box;
  }
</style>
