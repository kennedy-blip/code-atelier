<script>
  import { detectRedosVulnerabilities } from '../services/SnippetEngineMirror.js';

  let regexInput = $state('(a+)+$');
  let auditResult = $state(null);

  function runAudit() {
    auditResult = detectRedosVulnerabilities(regexInput);
  }

  runAudit();
</script>

<div class="redos-card">
  <div class="card-header">
    <h3>ReDoS Vulnerability Inspector</h3>
    <p>Detects exponential O(2^N) & polynomial backtracking states with pathological probe inputs.</p>
  </div>

  <div class="input-row">
    <input
      type="text"
      bind:value={regexInput}
      class="regex-field"
      placeholder="e.g. (a+)+$"
    />
    <button class="audit-btn" onclick={runAudit}>Inspect Pattern</button>
  </div>

  {#if auditResult}
    <div class="status-box severity-{auditResult.severity.toLowerCase()}">
      <div class="severity-header">
        <span class="badge">{auditResult.severity}</span>
        <span class="summary">
          {auditResult.is_vulnerable ? 'Catastrophic Backtracking Risk Detected!' : 'Pattern Passed Safe Backtracking Checks.'}
        </span>
      </div>

      {#if auditResult.warnings.length > 0}
        <ul class="warnings-list">
          {#each auditResult.warnings as warn}
            <li>{warn}</li>
          {/each}
        </ul>
      {/if}
    </div>

    <!-- Pathological Probe Vectors -->
    <div class="probe-section">
      <h4>Dynamic Probe Execution Logs:</h4>
      <div class="probe-list">
        {#each auditResult.probe_runs as run}
          <div class="probe-item">
            <span class="probe-payload">{run.payload_preview} (len: {run.payload_length})</span>
            <span class="probe-time {run.elapsed_ms > 20 ? 'high-latency' : ''}">{run.elapsed_ms} ms</span>
            <span class="probe-match">{run.matched ? 'MATCH' : 'NO MATCH'}</span>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .redos-card {
    height: 100%;
    padding: 24px;
    background: rgba(13, 17, 23, 0.95);
    color: #e6edf3;
    overflow-y: auto;
  }

  .card-header h3 {
    margin: 0 0 6px 0;
    font-size: 18px;
    color: #f85149;
  }
  .card-header p {
    margin: 0 0 20px 0;
    font-size: 13px;
    opacity: 0.6;
  }

  .input-row {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
  }

  .regex-field {
    flex: 1;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.15);
    padding: 10px 14px;
    border-radius: 8px;
    color: #fff;
    font-family: 'Fira Code', monospace;
    font-size: 14px;
  }

  .audit-btn {
    background: #da3633;
    border: none;
    color: #fff;
    padding: 10px 18px;
    border-radius: 8px;
    font-weight: 600;
    cursor: pointer;
  }

  .status-box {
    padding: 16px;
    border-radius: 10px;
    margin-bottom: 24px;
  }

  .severity-critical {
    background: rgba(218, 54, 51, 0.15);
    border: 1px solid #da3633;
  }
  .severity-clean {
    background: rgba(46, 160, 67, 0.15);
    border: 1px solid #2ea043;
  }

  .badge {
    font-weight: 800;
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.2);
    margin-right: 8px;
  }

  .warnings-list {
    margin: 12px 0 0 0;
    padding-left: 20px;
    font-size: 13px;
    color: #ff7b72;
  }

  .probe-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 10px;
  }

  .probe-item {
    display: flex;
    justify-content: space-between;
    background: rgba(255, 255, 255, 0.04);
    padding: 8px 14px;
    border-radius: 6px;
    font-family: 'Fira Code', monospace;
    font-size: 12px;
  }

  .probe-time.high-latency {
    color: #f85149;
    font-weight: 700;
  }
</style>
