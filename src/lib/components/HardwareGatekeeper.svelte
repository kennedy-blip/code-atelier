<script>
  let { onClose } = $props();

  let webglStatus = $state('ACTIVE');
  let workerStatus = $state('ACTIVE');
  let clipboardStatus = $state('ACTIVE');
  let wakeLockStatus = $state('SIMULATOR ACTIVE');
</script>

<div class="modal-backdrop" onclick={onClose}>
  <div class="modal-card" onclick={(e) => e.stopPropagation()}>
    <div class="modal-header">
      <h3>Hardware & Engine Gatekeeper</h3>
      <button class="close-btn" onclick={onClose}>✕</button>
    </div>

    <div class="gatekeeper-list">
      <div class="gate-item">
        <div class="gate-info">
          <span class="gate-name">WebGL2 3D Shader Pipeline</span>
          <span class="gate-desc">Hardware-accelerated GLSL context</span>
        </div>
        <span class="badge badge-active">{webglStatus}</span>
      </div>

      <div class="gate-item">
        <div class="gate-info">
          <span class="gate-name">Isolated Web Worker Threading</span>
          <span class="gate-desc">Non-blocking algorithmic profiling</span>
        </div>
        <span class="badge badge-active">{workerStatus}</span>
      </div>

      <div class="gate-item">
        <div class="gate-info">
          <span class="gate-name">Async System Clipboard</span>
          <span class="gate-desc">Zero-permission share pack exports</span>
        </div>
        <span class="badge badge-active">{clipboardStatus}</span>
      </div>

      <div class="gate-item">
        <div class="gate-info">
          <span class="gate-name">Screen Wake Lock API</span>
          <span class="gate-desc">Keeps screen illuminated during runs</span>
        </div>
        <span class="badge badge-simulator">{wakeLockStatus}</span>
      </div>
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
    max-width: 440px;
    background: #0d1117;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 16px;
    padding: 24px;
    color: #e6edf3;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }

  .modal-header h3 {
    margin: 0;
    font-size: 16px;
  }

  .close-btn {
    background: transparent;
    border: none;
    color: #8b949e;
    font-size: 16px;
    cursor: pointer;
  }

  .gatekeeper-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .gate-item {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    padding: 12px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .gate-name {
    display: block;
    font-weight: 600;
    font-size: 13px;
  }

  .gate-desc {
    display: block;
    font-size: 11px;
    opacity: 0.6;
  }

  .badge {
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 10px;
    font-weight: 700;
  }

  .badge-active {
    background: rgba(46, 160, 67, 0.2);
    color: #3fb950;
    border: 1px solid #2ea043;
  }

  .badge-simulator {
    background: rgba(210, 153, 34, 0.2);
    color: #d29922;
    border: 1px solid #d29922;
  }
</style>
