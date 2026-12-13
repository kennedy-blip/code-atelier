<script>
  import { onMount } from 'svelte';
  import { atelier } from '../stores/atelierStore.js';
  import { encodeSharePack, decodeSharePack, buildShareUrl } from '../services/SharePackService.js';
  import { generateSnippetChecksum } from '../services/SnippetEngineMirror.js';
  import { vault } from '../services/VaultStorage.js';

  let { onClose } = $props();

  let mode = $state('export'); // 'export' | 'import'
  let shareUri = $state('');
  let shareUrl = $state('');
  let importText = $state('');
  let status = $state('');
  let busy = $state(false);
  let isNative = $state(false);

  async function generatePack() {
    busy = true;
    status = '';
    try {
      const uri = await encodeSharePack(atelier.currentSnippet);
      shareUri = uri;
      shareUrl = buildShareUrl(uri);
      const hash = await generateSnippetChecksum({
        html: atelier.currentSnippet.html,
        css: atelier.currentSnippet.css,
        js: atelier.currentSnippet.js,
        py: atelier.currentSnippet.py
      });
      await vault.storeSharePack('pack_' + Date.now(), hash, uri);
      status = 'Pack generated and archived to vault.';
    } catch (err) {
      status = 'Error: ' + err.message;
    }
    busy = false;
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      status = 'Share link copied to clipboard.';
    } catch {
      status = 'Clipboard unavailable — copy the link manually.';
    }
  }

  async function copyUri() {
    try {
      await navigator.clipboard.writeText(shareUri);
      status = 'Pack URI copied to clipboard.';
    } catch {
      status = 'Clipboard unavailable — copy the URI manually.';
    }
  }

  async function shareNative() {
    try {
      const { Capacitor } = await import('@capacitor/core');
      const bridge = Capacitor.registerPlugin('SnippetNativeBridge');
      await bridge.shareSnippetPack({ payload: shareUri.replace('CODE-ATELIER://v1:', ''), title: atelier.currentSnippet.title });
      status = 'Opened native share sheet.';
    } catch (err) {
      status = 'Native share unavailable: ' + err.message;
    }
  }

  async function doImport() {
    busy = true;
    status = '';
    try {
      const data = await decodeSharePack(importText);
      atelier.currentSnippet.title = data.title || 'Imported Snippet';
      atelier.currentSnippet.html = data.html || '';
      atelier.currentSnippet.css = data.css || '';
      atelier.currentSnippet.js = data.js || '';
      atelier.currentSnippet.py = data.py || '';
      atelier.addLog('system', `Share pack imported: ${data.title || 'Untitled'}`);
      status = 'Imported successfully.';
    } catch (err) {
      status = 'Import failed: ' + err.message;
    }
    busy = false;
  }

  onMount(async () => {
    try {
      const { Capacitor } = await import('@capacitor/core');
      isNative = Capacitor.isNativePlatform();
    } catch { /* web build: no native bridge */ }
    await generatePack();
  });
</script>

<div class="modal-backdrop" onclick={onClose}>
  <div class="modal-card" onclick={(e) => e.stopPropagation()}>
    <div class="modal-header">
      <h3>Zero-Server Share Packs</h3>
      <button class="close-btn" onclick={onClose}>✕</button>
    </div>

    <div class="mode-tabs">
      <button class="mode-tab {mode === 'export' ? 'active' : ''}" onclick={() => mode = 'export'}>Export</button>
      <button class="mode-tab {mode === 'import' ? 'active' : ''}" onclick={() => mode = 'import'}>Import</button>
    </div>

    {#if mode === 'export'}
      <div class="export-pane">
        <label class="field-label">Deep link (opens this snippet)</label>
        <textarea class="field-area" readonly value={shareUrl} rows="3"></textarea>
        <label class="field-label">Pack URI (CODE-ATELIER://v1:…)</label>
        <textarea class="field-area" readonly value={shareUri} rows="4"></textarea>
        <div class="btn-row">
          <button class="primary-btn" onclick={copyLink} disabled={busy || !shareUrl}>Copy Link</button>
          <button class="ghost-btn" onclick={copyUri} disabled={busy || !shareUri}>Copy URI</button>
          {#if isNative}
            <button class="ghost-btn" onclick={shareNative} disabled={busy}>Share via Android</button>
          {/if}
        </div>
      </div>
    {:else}
      <div class="import-pane">
        <label class="field-label">Paste a pack URI or share link</label>
        <textarea class="field-area" bind:value={importText} rows="6" placeholder="CODE-ATELIER://v1:g.…"></textarea>
        <div class="btn-row">
          <button class="primary-btn" onclick={doImport} disabled={busy || !importText.trim()}>Import Snippet</button>
        </div>
      </div>
    {/if}

    {#if status}
      <div class="status-line">{status}</div>
    {/if}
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
    background: #0d1117;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 16px;
    padding: 24px;
    color: #e6edf3;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .modal-header h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
  }

  .close-btn {
    background: transparent;
    border: none;
    color: #8b949e;
    font-size: 16px;
    cursor: pointer;
  }

  .mode-tabs {
    display: flex;
    gap: 6px;
    margin-bottom: 16px;
  }

  .mode-tab {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #8b949e;
    padding: 6px 14px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .mode-tab.active {
    background: rgba(88, 166, 255, 0.15);
    color: #58a6ff;
    border-color: #58a6ff;
  }

  .field-label {
    display: block;
    font-size: 11px;
    font-weight: 600;
    opacity: 0.7;
    margin: 12px 0 6px 0;
  }

  .field-area {
    width: 100%;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    color: #e6edf3;
    font-family: 'Fira Code', monospace;
    font-size: 11px;
    padding: 10px;
    resize: vertical;
    box-sizing: border-box;
    word-break: break-all;
  }

  .btn-row {
    display: flex;
    gap: 8px;
    margin-top: 16px;
    flex-wrap: wrap;
  }

  .primary-btn {
    background: #1f6feb;
    border: none;
    color: #fff;
    padding: 8px 16px;
    border-radius: 8px;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
  }

  .primary-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .ghost-btn {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #e6edf3;
    padding: 8px 14px;
    border-radius: 8px;
    font-size: 12px;
    cursor: pointer;
  }

  .status-line {
    margin-top: 14px;
    font-size: 12px;
    color: #58a6ff;
    font-family: 'Fira Code', monospace;
  }
</style>
