<script>
  import { onMount } from 'svelte';
  import { atelier } from './lib/stores/atelierStore.js';
  import { decodeSharePack } from './lib/services/SharePackService.js';
  import { vault } from './lib/services/VaultStorage.js';
  import NavigationDock from './lib/components/NavigationDock.svelte';
  import EditorSurface from './lib/components/EditorSurface.svelte';
  import LivePreviewSandbox from './lib/components/LivePreviewSandbox.svelte';
  import ConsoleDrawer from './lib/components/ConsoleDrawer.svelte';
  import RedosInspector from './lib/components/RedosInspector.svelte';
  import BigOProfiler from './lib/components/BigOProfiler.svelte';
  import GlslStudio from './lib/components/GlslStudio.svelte';
  import AdminInspector from './lib/components/AdminInspector.svelte';
  import ApkDownloadModal from './lib/components/ApkDownloadModal.svelte';
  import HardwareGatekeeper from './lib/components/HardwareGatekeeper.svelte';
  import SharePackModal from './lib/components/SharePackModal.svelte';

  let isConsoleOpen = $state(false);
  let showApkModal = $state(false);
  let showGatekeeper = $state(false);
  let showShareModal = $state(false);

  // Dynamic Theme Palette Map
  const themes = {
    obsidian: { bg: '#090d16', text: '#e6edf3', panel: 'rgba(13, 17, 23, 0.85)', accent: '#00f2fe' },
    daylight: { bg: '#f4f6f8', text: '#1f2328', panel: 'rgba(255, 255, 255, 0.9)', accent: '#0969da' },
    amber: { bg: '#140c02', text: '#ffbe76', panel: 'rgba(28, 16, 4, 0.92)', accent: '#f0932b' },
    eco: { bg: '#050709', text: '#9be9a8', panel: 'rgba(10, 14, 18, 0.95)', accent: '#2ea043' }
  };

  function applySnippetData(data) {
    atelier.currentSnippet.title = data.title || 'Untitled Snippet';
    atelier.currentSnippet.html = data.html ?? atelier.currentSnippet.html;
    atelier.currentSnippet.css = data.css ?? atelier.currentSnippet.css;
    atelier.currentSnippet.js = data.js ?? atelier.currentSnippet.js;
    atelier.currentSnippet.py = data.py ?? atelier.currentSnippet.py;
  }

  onMount(async () => {
    // 10-Second rule: Playground ready immediately with bundled demo
    atelier.addLog('system', '[CODE-ATELIER] Engine initialized. Sandbox active.');

    // Zero-server share pack deep link: #pack=CODE-ATELIER://v1:…
    if (location.hash.includes('pack=')) {
      try {
        const data = await decodeSharePack(location.hash);
        applySnippetData(data);
        atelier.addLog('system', `Share pack imported: ${data.title || 'Untitled'}`);
        return;
      } catch (err) {
        atelier.addLog('error', `Share pack import failed: ${err.message}`);
      }
    }

    // Offline-first restore: reload the most recently autosaved snippet.
    try {
      const saved = await vault.getAllSnippets();
      if (saved.length > 0) {
        const last = [...saved].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
        applySnippetData(last);
        atelier.addLog('system', `Restored saved snippet: ${last.title || 'Untitled'}`);
      }
    } catch {
      // Vault unavailable — bundled demo remains active.
    }
  });
</script>

<div
  class="atelier-root theme-{atelier.theme}"
  style="--bg-main: {themes[atelier.theme].bg}; --text-main: {themes[atelier.theme].text}; --panel-bg: {themes[atelier.theme].panel}; --accent-color: {themes[atelier.theme].accent};"
>
  <!-- Background Noise & GLSL Canvas Underlay -->
  <div class="noise-overlay" aria-hidden="true"></div>

  <!-- Header & Status Bar (<= 8% Chrome Invariant) -->
  <header class="atelier-header">
    <div class="brand-cluster">
      <div class="brand-logo">
        <span class="logo-glyph">&lt;/&gt;</span>
      </div>
      <div class="brand-text">
        <span class="brand-title">CODE-ATELIER</span>
        <span class="brand-version">v1.0.0-b65</span>
      </div>
    </div>

    <!-- Assist Mode Switcher -->
    <div class="assist-badge-group">
      <button
        class="assist-btn {atelier.assistMode === 'Guided' ? 'active' : ''}"
        onclick={() => atelier.assistMode = 'Guided'}
      >Guided</button>
      <button
        class="assist-btn {atelier.assistMode === 'Professional' ? 'active' : ''}"
        onclick={() => atelier.assistMode = 'Professional'}
      >Pro</button>
      <button
        class="assist-btn {atelier.assistMode === 'Algorithmic' ? 'active' : ''}"
        onclick={() => atelier.assistMode = 'Algorithmic'}
      >Algorithm</button>
    </div>

    <!-- Preview Target Mode Toggle -->
    <div class="viewport-toggle-group">
      <button
        class="mode-toggle {atelier.previewMode === 'desktop' ? 'active' : ''}"
        onclick={() => atelier.previewMode = 'desktop'}
        title="Full Canvas Mode"
      >
        Desktop
      </button>
      <button
        class="mode-toggle {atelier.previewMode === 'apk_preview' ? 'active' : ''}"
        onclick={() => atelier.previewMode = 'apk_preview'}
        title="Mobile APK Frame Preview"
      >
        APK Frame
      </button>
    </div>

    <!-- Theme Switcher -->
    <div class="theme-dots" title="Theme">
      {#each Object.entries(themes) as [name, t]}
        <button
          class="theme-dot {atelier.theme === name ? 'active' : ''}"
          style="background: {t.accent}"
          title={name}
          onclick={() => atelier.theme = name}
        ></button>
      {/each}
    </div>

    <!-- Right Controls -->
    <div class="header-actions">
      <button class="icon-btn" onclick={() => showShareModal = true} title="Share pack">
        🔗 Share
      </button>
      <button class="icon-btn" onclick={() => showGatekeeper = !showGatekeeper} title="Hardware Gatekeeper">
        ⚡ Gatekeeper
      </button>
      <button class="icon-btn apk-btn" onclick={() => showApkModal = true}>
        📥 Download APK
      </button>
    </div>
  </header>

  <!-- Workspace Canvas -->
  <main class="atelier-workspace {atelier.previewMode === 'apk_preview' ? 'in-apk-frame' : ''}">
    {#if atelier.previewMode === 'apk_preview'}
      <div class="apk-frame-chassis">
        <div class="apk-speaker-notch"></div>
        <div class="apk-viewport">
          {#if atelier.activeTab === 'editor'}
            <EditorSurface />
          {:else if atelier.activeTab === 'sandbox'}
            <LivePreviewSandbox />
          {:else if atelier.activeTab === 'redos'}
            <RedosInspector />
          {:else if atelier.activeTab === 'profiler'}
            <BigOProfiler />
          {:else if atelier.activeTab === 'glsl'}
            <GlslStudio />
          {:else if atelier.activeTab === 'admin'}
            <AdminInspector />
          {/if}
        </div>
      </div>
    {:else}
      <!-- Full Surface Workspace (Split Editor / Sandbox) -->
      {#if atelier.activeTab === 'editor'}
        <div class="split-workspace">
          <div class="workspace-pane editor-pane">
            <EditorSurface />
          </div>
          <div class="workspace-pane sandbox-pane">
            <LivePreviewSandbox />
          </div>
        </div>
      {:else if atelier.activeTab === 'sandbox'}
        <LivePreviewSandbox fullScreen={true} />
      {:else if atelier.activeTab === 'redos'}
        <RedosInspector />
      {:else if atelier.activeTab === 'profiler'}
        <BigOProfiler />
      {:else if atelier.activeTab === 'glsl'}
        <GlslStudio />
      {:else if atelier.activeTab === 'admin'}
        <AdminInspector />
      {/if}
    {/if}
  </main>

  <!-- Floating Console Drawer -->
  <ConsoleDrawer isOpen={isConsoleOpen} toggle={() => isConsoleOpen = !isConsoleOpen} />

  <!-- Bottom Floating Glass Navigation Dock -->
  <NavigationDock
    onOpenConsole={() => isConsoleOpen = !isConsoleOpen}
  />

  <!-- Modals -->
  {#if showApkModal}
    <ApkDownloadModal onClose={() => showApkModal = false} />
  {/if}

  {#if showGatekeeper}
    <HardwareGatekeeper onClose={() => showGatekeeper = false} />
  {/if}

  {#if showShareModal}
    <SharePackModal onClose={() => showShareModal = false} />
  {/if}
</div>

<style>
  :global(body, html) {
    margin: 0;
    padding: 0;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background: #090d16;
  }

  .atelier-root {
    position: relative;
    width: 100vw;
    height: 100vh;
    background: var(--bg-main);
    color: var(--text-main);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    transition: background 0.3s ease, color 0.3s ease;
  }

  .noise-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.035;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
    z-index: 1;
  }

  .atelier-header {
    height: 48px;
    background: var(--panel-bg);
    backdrop-filter: blur(16px);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px;
    z-index: 20;
  }

  .brand-cluster {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .brand-logo {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    background: linear-gradient(135deg, var(--accent-color), #4facfe);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #000;
    font-family: 'Fira Code', monospace;
    font-weight: 800;
    font-size: 11px;
  }

  .brand-title {
    font-weight: 700;
    font-size: 13px;
    letter-spacing: 0.5px;
  }

  .brand-version {
    font-size: 10px;
    opacity: 0.5;
    margin-left: 4px;
    font-family: 'Fira Code', monospace;
  }

  .assist-badge-group, .viewport-toggle-group {
    display: flex;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 8px;
    padding: 2px;
    border: 1px solid rgba(255, 255, 255, 0.05);
  }

  .assist-btn, .mode-toggle {
    background: transparent;
    border: none;
    color: var(--text-main);
    opacity: 0.6;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .assist-btn.active, .mode-toggle.active {
    opacity: 1;
    background: rgba(255, 255, 255, 0.12);
    color: var(--accent-color);
  }

  .theme-dots {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .theme-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid transparent;
    cursor: pointer;
    opacity: 0.55;
    transition: all 0.2s ease;
    padding: 0;
  }

  .theme-dot:hover {
    opacity: 0.9;
  }

  .theme-dot.active {
    opacity: 1;
    border-color: rgba(255, 255, 255, 0.7);
    transform: scale(1.15);
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .icon-btn {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: var(--text-main);
    padding: 5px 12px;
    border-radius: 7px;
    font-size: 12px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .icon-btn:hover {
    background: rgba(255, 255, 255, 0.12);
  }

  .apk-btn {
    background: linear-gradient(135deg, rgba(0, 242, 254, 0.2), rgba(79, 172, 254, 0.2));
    border-color: var(--accent-color);
    color: var(--accent-color);
    font-weight: 600;
  }

  .atelier-workspace {
    flex: 1;
    position: relative;
    overflow: hidden;
    z-index: 10;
  }

  .split-workspace {
    display: grid;
    grid-template-columns: 1fr 1fr;
    width: 100%;
    height: 100%;
  }

  .workspace-pane {
    height: 100%;
    overflow: hidden;
    position: relative;
  }

  .editor-pane {
    border-right: 1px solid rgba(255, 255, 255, 0.08);
  }

  /* APK Preview Chassis Simulator */
  .in-apk-frame {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }

  .apk-frame-chassis {
    width: 380px;
    height: 740px;
    background: #000;
    border: 6px solid #2d3748;
    border-radius: 40px;
    box-shadow: 0 25px 60px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.1);
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .apk-speaker-notch {
    width: 90px;
    height: 14px;
    background: #1a202c;
    border-radius: 0 0 10px 10px;
    margin: 0 auto;
    z-index: 30;
  }

  .apk-viewport {
    flex: 1;
    overflow: hidden;
    position: relative;
  }

  @media (max-width: 860px) {
    .split-workspace {
      grid-template-columns: 1fr;
      grid-template-rows: 1fr 1fr;
    }
  }
</style>
