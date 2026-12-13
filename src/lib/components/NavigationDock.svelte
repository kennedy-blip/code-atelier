<script>
  import { atelier } from '../stores/atelierStore.js';

  let { onOpenConsole } = $props();
</script>

<nav class="atelier-dock">
  <div class="dock-pill">
    <button
      class="dock-item {atelier.activeTab === 'editor' ? 'active' : ''}"
      onclick={() => atelier.activeTab = 'editor'}
      title="Code Editor"
    >
      <span class="icon">✏️</span>
      <span class="label">Editor</span>
    </button>

    <button
      class="dock-item {atelier.activeTab === 'sandbox' ? 'active' : ''}"
      onclick={() => atelier.activeTab = 'sandbox'}
      title="Live Preview Sandbox"
    >
      <span class="icon">🖥️</span>
      <span class="label">Sandbox</span>
    </button>

    <button
      class="dock-item {atelier.activeTab === 'profiler' ? 'active' : ''}"
      onclick={() => atelier.activeTab = 'profiler'}
      title="Big-O Complexity Profiler"
    >
      <span class="icon">📈</span>
      <span class="label">Big-O</span>
    </button>

    <button
      class="dock-item {atelier.activeTab === 'redos' ? 'active' : ''}"
      onclick={() => atelier.activeTab = 'redos'}
      title="ReDoS Static Inspector"
    >
      <span class="icon">🛡️</span>
      <span class="label">ReDoS</span>
    </button>

    <button
      class="dock-item {atelier.activeTab === 'glsl' ? 'active' : ''}"
      onclick={() => atelier.activeTab = 'glsl'}
      title="GLSL Raymarch Studio"
    >
      <span class="icon">◈</span>
      <span class="label">GLSL</span>
    </button>

    <div class="divider"></div>

    <button class="dock-item" onclick={onOpenConsole} title="Virtual Console">
      <span class="icon">📟</span>
      <span class="label">Logs ({atelier.consoleLogs.length})</span>
    </button>

    <button
      class="dock-item {atelier.activeTab === 'admin' ? 'active' : ''}"
      onclick={() => atelier.activeTab = 'admin'}
      title="Admin & Parity Golden Vectors"
    >
      <span class="icon">⚙️</span>
      <span class="label">Admin</span>
    </button>
  </div>
</nav>

<style>
  .atelier-dock {
    position: fixed;
    bottom: 16px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 50;
    pointer-events: auto;
  }

  .dock-pill {
    background: rgba(13, 17, 23, 0.85);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 30px;
    padding: 6px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05);
  }

  .dock-item {
    background: transparent;
    border: none;
    color: #8b949e;
    padding: 6px 10px;
    border-radius: 18px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .dock-item:hover {
    color: #fff;
    background: rgba(255, 255, 255, 0.08);
  }

  .dock-item.active {
    color: #58a6ff;
    background: rgba(88, 166, 255, 0.15);
  }

  .icon {
    font-size: 16px;
  }

  .label {
    font-size: 9px;
    font-weight: 600;
  }

  .divider {
    width: 1px;
    height: 24px;
    background: rgba(255, 255, 255, 0.1);
    margin: 0 4px;
  }
</style>
