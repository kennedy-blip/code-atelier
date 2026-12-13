<script>
  import { atelier } from '../stores/atelierStore.js';

  let { isOpen = false, toggle } = $props();

  let filter = $state('all');
  let bodyEl;

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'system', label: 'System' },
    { id: 'stdout', label: 'Stdout' },
    { id: 'error', label: 'Error' },
    { id: 'warn', label: 'Warn' }
  ];

  function matches(log) {
    if (filter === 'all') return true;
    if (filter === 'system') return log.type === 'system';
    if (filter === 'stdout') return ['stdout', 'log', 'info'].includes(log.type);
    if (filter === 'error') return ['error', 'stderr'].includes(log.type);
    if (filter === 'warn') return log.type === 'warn';
    return true;
  }

  let visibleLogs = $derived(atelier.consoleLogs.filter(matches));

  $effect(() => {
    atelier.consoleLogs.length;
    if (bodyEl) bodyEl.scrollTop = bodyEl.scrollHeight;
  });

  async function copyLogs() {
    const text = visibleLogs.map(l => `[${l.time}] [${l.type.toUpperCase()}] ${l.text}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      atelier.addLog('system', 'Console logs copied to clipboard.');
    } catch {
      atelier.addLog('error', 'Clipboard unavailable.');
    }
  }

  function downloadLogs() {
    const text = visibleLogs.map(l => `[${l.time}] [${l.type.toUpperCase()}] ${l.text}`).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'code-atelier-console.log';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
</script>

{#if isOpen}
  <div class="console-drawer">
    <div class="drawer-header">
      <div class="header-title">
        <span class="icon">📟</span>
        <span>Virtual Execution Console</span>
      </div>
      <div class="filter-chips">
        {#each filters as f}
          <button
            class="chip {filter === f.id ? 'active' : ''}"
            onclick={() => filter = f.id}
          >{f.label}</button>
        {/each}
      </div>
      <div class="header-actions">
        <button class="action-btn" onclick={copyLogs}>Copy</button>
        <button class="action-btn" onclick={downloadLogs}>Download</button>
        <button class="action-btn" onclick={() => atelier.clearLogs()}>Clear</button>
        <button class="action-btn close-btn" onclick={toggle}>✕</button>
      </div>
    </div>

    <div class="drawer-body" bind:this={bodyEl}>
      {#if visibleLogs.length === 0}
        <div class="empty-state">No console events captured yet.</div>
      {:else}
        {#each visibleLogs as log (log.id)}
          <div class="log-entry log-{log.type}">
            <span class="log-time">{log.time}</span>
            <span class="log-type-tag">[{log.type.toUpperCase()}]</span>
            <span class="log-msg">{log.text}</span>
          </div>
        {/each}
      {/if}
    </div>
  </div>
{/if}

<style>
  .console-drawer {
    position: fixed;
    bottom: 74px;
    left: 20px;
    right: 20px;
    max-width: 900px;
    margin: 0 auto;
    height: 240px;
    background: rgba(13, 17, 23, 0.95);
    backdrop-filter: blur(24px);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 14px;
    z-index: 45;
    display: flex;
    flex-direction: column;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
  }

  .drawer-header {
    min-height: 36px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 12px;
    font-size: 12px;
    font-weight: 600;
    gap: 10px;
    flex-wrap: wrap;
  }

  .header-title {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .filter-chips {
    display: flex;
    gap: 4px;
  }

  .chip {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #8b949e;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
  }

  .chip.active {
    background: rgba(88, 166, 255, 0.2);
    color: #58a6ff;
    border-color: #58a6ff;
  }

  .header-actions {
    display: flex;
    gap: 6px;
  }

  .action-btn {
    background: rgba(255, 255, 255, 0.08);
    border: none;
    color: #fff;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 11px;
    cursor: pointer;
  }

  .drawer-body {
    flex: 1;
    overflow-y: auto;
    padding: 8px 12px;
    font-family: 'Fira Code', monospace;
    font-size: 11px;
  }

  .log-entry {
    padding: 3px 0;
    display: flex;
    gap: 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.02);
  }

  .log-time { opacity: 0.4; }
  .log-type-tag { font-weight: 700; }
  .log-error, .log-stderr { color: #f85149; }
  .log-warn { color: #d29922; }
  .log-system { color: #58a6ff; }
  .log-stdout, .log-log { color: #e6edf3; }
</style>
