<script>
  import { onMount } from 'svelte';
  import { atelier } from '../stores/atelierStore.js';
  import { vault } from '../services/VaultStorage.js';

  let { onClose } = $props();

  let revisions = $state([]);
  let loading = $state(true);

  onMount(async () => {
    try {
      const revs = await vault.getRevisions(atelier.currentSnippet.id);
      revisions = [...revs].sort((a, b) => b.timestamp - a.timestamp);
    } catch {
      revisions = [];
    }
    loading = false;
  });

  function restore(rev) {
    atelier.currentSnippet.html = rev.payload.html ?? '';
    atelier.currentSnippet.css = rev.payload.css ?? '';
    atelier.currentSnippet.js = rev.payload.js ?? '';
    atelier.currentSnippet.py = rev.payload.py ?? '';
    atelier.addLog('system', `Restored revision ${rev.revisionId}`);
    onClose();
  }

  function payloadSize(rev) {
    try {
      return (JSON.stringify(rev.payload).length / 1024).toFixed(1) + ' KB';
    } catch {
      return '—';
    }
  }
</script>

<div class="modal-backdrop" onclick={onClose}>
  <div class="modal-card" onclick={(e) => e.stopPropagation()}>
    <div class="modal-header">
      <h3>Revision History — {atelier.currentSnippet.title}</h3>
      <button class="close-btn" onclick={onClose}>✕</button>
    </div>

    <div class="rev-list">
      {#if loading}
        <div class="empty-state">Loading revisions…</div>
      {:else if revisions.length === 0}
        <div class="empty-state">No revisions yet — edit the snippet and it will be snapshotted automatically.</div>
      {:else}
        {#each revisions as rev (rev.revisionId)}
          <div class="rev-item">
            <div class="rev-info">
              <span class="rev-id">{rev.revisionId}</span>
              <span class="rev-meta">{new Date(rev.timestamp).toLocaleString()} · {payloadSize(rev)}</span>
            </div>
            <button class="restore-btn" onclick={() => restore(rev)}>Restore</button>
          </div>
        {/each}
      {/if}
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(8px);
    z-index: 100;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }

  .modal-card {
    width: 100%;
    max-width: 520px;
    max-height: 70vh;
    background: #0d1117;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 16px;
    padding: 24px;
    color: #e6edf3;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
    display: flex;
    flex-direction: column;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .modal-header h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
  }

  .close-btn {
    background: transparent;
    border: none;
    color: #8b949e;
    font-size: 16px;
    cursor: pointer;
  }

  .rev-list {
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .empty-state {
    font-size: 12px;
    opacity: 0.6;
    padding: 16px 0;
  }

  .rev-item {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    padding: 10px 12px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .rev-id {
    display: block;
    font-family: 'Fira Code', monospace;
    font-size: 11px;
    color: #58a6ff;
  }

  .rev-meta {
    display: block;
    font-size: 11px;
    opacity: 0.6;
    margin-top: 2px;
  }

  .restore-btn {
    background: rgba(88, 166, 255, 0.15);
    border: 1px solid #58a6ff;
    color: #58a6ff;
    padding: 5px 12px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
</style>
