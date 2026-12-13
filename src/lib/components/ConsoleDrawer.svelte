<script>
  import { atelier } from '../stores/atelierStore.js';

  let { isOpen = false, toggle } = $props();
</script>

{#if isOpen}
  <div class="console-drawer">
    <div class="drawer-header">
      <div class="header-title">
        <span class="icon">📟</span>
        <span>Virtual Execution Console</span>
      </div>
      <div class="header-actions">
        <button class="action-btn" onclick={() => atelier.clearLogs()}>Clear</button>
        <button class="action-btn close-btn" onclick={toggle}>✕</button>
      </div>
    </div>

    <div class="drawer-body">
      {#if atelier.consoleLogs.length === 0}
        <div class="empty-state">No console events captured yet.</div>
      {:else}
        {#each atelier.consoleLogs as log (log.id)}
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
    height: 36px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 12px;
    font-size: 12px;
    font-weight: 600;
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
