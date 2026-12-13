<script>
  import { onMount } from 'svelte';
  import { atelier } from '../stores/atelierStore.js';
  import { pythonEngine } from '../services/PyodideRunner.js';
  import { vault } from '../services/VaultStorage.js';
  import RevisionHistoryModal from './RevisionHistoryModal.svelte';

  let textareaEl;
  let gutterEl;
  let showHistory = $state(false);
  let savedSnippets = $state([]);
  let pyMode = $state(pythonEngine.engineMode);

  let currentCode = $derived.by(() => {
    if (atelier.activeLangTab === 'html') return atelier.currentSnippet.html;
    if (atelier.activeLangTab === 'css') return atelier.currentSnippet.css;
    if (atelier.activeLangTab === 'js') return atelier.currentSnippet.js;
    if (atelier.activeLangTab === 'py') return atelier.currentSnippet.py;
    return '';
  });

  let lineNumbers = $derived(
    currentCode.split('\n').map((_, i) => i + 1).join('\n')
  );

  let snippetOptions = $derived.by(() => {
    const opts = savedSnippets.map(s => ({ id: s.id, title: s.title || s.id }));
    if (!opts.some(o => o.id === atelier.currentSnippet.id)) {
      opts.unshift({ id: atelier.currentSnippet.id, title: (atelier.currentSnippet.title || 'Untitled') + ' (unsaved)' });
    }
    return opts;
  });

  let saveTimer = null;

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        await vault.saveSnippet({
          id: atelier.currentSnippet.id,
          title: atelier.currentSnippet.title,
          language: 'web',
          html: atelier.currentSnippet.html,
          css: atelier.currentSnippet.css,
          js: atelier.currentSnippet.js,
          py: atelier.currentSnippet.py
        });
        await vault.recordRevision(atelier.currentSnippet.id, {
          html: atelier.currentSnippet.html,
          css: atelier.currentSnippet.css,
          js: atelier.currentSnippet.js,
          py: atelier.currentSnippet.py
        });
        await refreshSnippets();
      } catch {
        // Vault unavailable (private mode etc.) — editing continues in-memory.
      }
    }, 800);
  }

  async function refreshSnippets() {
    try {
      savedSnippets = await vault.getAllSnippets();
    } catch {
      savedSnippets = [];
    }
  }

  function loadSnippetById(id) {
    const s = savedSnippets.find(x => x.id === id);
    if (!s) return;
    atelier.currentSnippet.id = s.id;
    atelier.currentSnippet.title = s.title || 'Untitled Snippet';
    atelier.currentSnippet.html = s.html ?? '';
    atelier.currentSnippet.css = s.css ?? '';
    atelier.currentSnippet.js = s.js ?? '';
    atelier.currentSnippet.py = s.py ?? '';
    atelier.addLog('system', `Loaded snippet: ${s.title || s.id}`);
  }

  async function newSnippet() {
    const id = 'snippet_' + Date.now();
    atelier.currentSnippet.id = id;
    atelier.currentSnippet.title = 'Untitled Snippet';
    atelier.currentSnippet.html = '<!-- New snippet -->\n<p>Hello, CODE-ATELIER.</p>';
    atelier.currentSnippet.css = 'body { font-family: sans-serif; padding: 20px; }';
    atelier.currentSnippet.js = 'console.log("New snippet ready.");';
    atelier.currentSnippet.py = 'print("Hello from Python")';
    try {
      await vault.saveSnippet({
        id,
        title: atelier.currentSnippet.title,
        language: 'web',
        html: atelier.currentSnippet.html,
        css: atelier.currentSnippet.css,
        js: atelier.currentSnippet.js,
        py: atelier.currentSnippet.py
      });
    } catch { /* in-memory only */ }
    await refreshSnippets();
    atelier.addLog('system', 'Created new snippet.');
  }

  async function deleteSnippet() {
    const id = atelier.currentSnippet.id;
    try {
      await vault.deleteSnippet(id);
    } catch { /* ignore */ }
    await refreshSnippets();
    atelier.addLog('system', `Deleted snippet: ${id}`);
    if (savedSnippets.length > 0) {
      loadSnippetById(savedSnippets[0].id);
    } else {
      atelier.setSnippet('neon_canvas');
    }
  }

  function updateCode(val) {
    if (atelier.activeLangTab === 'html') atelier.currentSnippet.html = val;
    else if (atelier.activeLangTab === 'css') atelier.currentSnippet.css = val;
    else if (atelier.activeLangTab === 'js') atelier.currentSnippet.js = val;
    else if (atelier.activeLangTab === 'py') atelier.currentSnippet.py = val;
    scheduleSave();
  }

  function syncScroll() {
    if (gutterEl && textareaEl) {
      gutterEl.scrollTop = textareaEl.scrollTop;
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = ta.value.slice(0, start) + '  ' + ta.value.slice(end);
      updateCode(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (atelier.activeLangTab === 'py') {
        runPythonScript();
      } else {
        atelier.addLog('system', '[Editor] Preview recompiled (Ctrl+Enter).');
      }
    }
  }

  function loadTemplate(key) {
    if (!key) return;
    atelier.setSnippet(key);
    atelier.activeLangTab = 'html';
  }

  async function runPythonScript() {
    atelier.addLog('system', '[Pyodide] Executing Python script...');
    const res = await pythonEngine.runPython(atelier.currentSnippet.py, (log) => {
      atelier.addLog(log.type, log.text);
    });
    pyMode = pythonEngine.engineMode;
    if (res.success) {
      atelier.addLog('system', `[Execution Finished in ${res.elapsed_ms}ms] [Mode: ${res.mode}]`);
    } else {
      atelier.addLog('stderr', `[Error: ${res.error}]`);
    }
  }

  onMount(() => {
    refreshSnippets();
    pyMode = pythonEngine.engineMode;
  });
</script>

<div class="editor-container">
  <!-- Snippet Manager Bar -->
  <div class="snippet-bar">
    <input
      class="title-input"
      value={atelier.currentSnippet.title}
      oninput={(e) => { atelier.currentSnippet.title = e.currentTarget.value; scheduleSave(); }}
      placeholder="Snippet title"
      title="Snippet title"
    />
    <select
      class="snippet-select"
      value={atelier.currentSnippet.id}
      onchange={(e) => loadSnippetById(e.currentTarget.value)}
      title="Switch snippet"
    >
      {#each snippetOptions as opt}
        <option value={opt.id}>{opt.title}</option>
      {/each}
    </select>
    <button class="mini-btn" onclick={newSnippet} title="New snippet">＋ New</button>
    <button class="mini-btn" onclick={() => showHistory = true} title="Revision history">History</button>
    <button class="mini-btn danger" onclick={deleteSnippet} title="Delete snippet">🗑</button>
  </div>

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

    <div class="editor-actions">
      <select class="template-select" onchange={(e) => loadTemplate(e.currentTarget.value)} title="Load bundled template">
        <option value="">Templates…</option>
        <option value="neon_canvas">Neon Cyber-Grid</option>
        <option value="redos_lab">ReDoS Lab</option>
        <option value="big_o_lab">Big-O Lab</option>
      </select>
      {#if atelier.activeLangTab === 'py'}
        <span class="py-pill {pyMode === 'WASM_PYODIDE' ? 'wasm' : pyMode === 'SIMULATOR ACTIVE' ? 'sim' : ''}">
          {pyMode === 'WASM_PYODIDE' ? 'WASM' : pyMode === 'SIMULATOR ACTIVE' ? 'SIMULATOR' : 'UNLOADED'}
        </span>
        <button class="run-py-btn" onclick={runPythonScript}>
          ▶ Run Python
        </button>
      {/if}
    </div>
  </div>

  <!-- Code Surface with Line Numbers -->
  <div class="code-area-wrapper">
    <div class="line-gutter" bind:this={gutterEl} aria-hidden="true"><pre>{lineNumbers}</pre></div>
    <textarea
      bind:this={textareaEl}
      class="code-textarea"
      value={currentCode}
      oninput={(e) => updateCode(e.currentTarget.value)}
      onkeydown={onKeyDown}
      onscroll={syncScroll}
      spellcheck="false"
      autocomplete="off"
      autocapitalize="off"
      title="Tab inserts spaces · Ctrl+Enter runs"
    ></textarea>
  </div>
</div>

{#if showHistory}
  <RevisionHistoryModal onClose={() => showHistory = false} />
{/if}

<style>
  .editor-container {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: rgba(13, 17, 23, 0.7);
  }

  .snippet-bar {
    height: 36px;
    background: rgba(0, 0, 0, 0.35);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 10px;
  }

  .title-input {
    flex: 1;
    min-width: 80px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #f0f6fc;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
  }

  .snippet-select {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #8b949e;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 11px;
    max-width: 160px;
    cursor: pointer;
  }

  .mini-btn {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #8b949e;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .mini-btn:hover {
    color: #fff;
    background: rgba(255, 255, 255, 0.12);
  }

  .mini-btn.danger:hover {
    color: #ff7b72;
    border-color: #da3633;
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

  .editor-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .template-select {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #8b949e;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 11px;
    cursor: pointer;
  }

  .py-pill {
    font-family: 'Fira Code', monospace;
    font-size: 9px;
    font-weight: 700;
    padding: 3px 7px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.08);
    color: #8b949e;
  }
  .py-pill.wasm { background: rgba(46, 160, 67, 0.2); color: #3fb950; }
  .py-pill.sim { background: rgba(210, 153, 34, 0.2); color: #d29922; }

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
    display: flex;
    overflow: hidden;
  }

  .line-gutter {
    width: 44px;
    flex-shrink: 0;
    overflow: hidden;
    background: rgba(0, 0, 0, 0.25);
    border-right: 1px solid rgba(255, 255, 255, 0.06);
    padding: 16px 8px 16px 0;
    text-align: right;
    user-select: none;
  }

  .line-gutter pre {
    margin: 0;
    font-family: 'Fira Code', monospace;
    font-size: 13px;
    line-height: 1.6;
    color: rgba(139, 148, 158, 0.55);
    white-space: pre;
  }

  .code-textarea {
    flex: 1;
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
