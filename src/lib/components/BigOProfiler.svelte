<script>
  import { onMount } from 'svelte';
  import { fitBigOComplexity } from '../services/SnippetEngineMirror.js';
  import { vault } from '../services/VaultStorage.js';

  let selectedAlgorithm = $state('bubble_sort');
  let isBenchmarking = $state(false);
  let benchmarkPoints = $state([]);
  let profileResult = $state(null);
  let runHistory = $state([]);

  async function loadHistory() {
    try {
      const runs = await vault.getAllBenchmarkRuns();
      runHistory = [...runs].sort((a, b) => b.timestamp - a.timestamp).slice(0, 5);
    } catch {
      runHistory = [];
    }
  }

  onMount(loadHistory);

  const algorithms = {
    bubble_sort: {
      name: 'Bubble Sort (O(N^2))',
      scales: [50, 200, 800, 2500, 7000],
      fn: (arr) => {
        const a = [...arr];
        for (let i = 0; i < a.length; i++) {
          for (let j = 0; j < a.length - i - 1; j++) {
            if (a[j] > a[j + 1]) {
              const temp = a[j];
              a[j] = a[j + 1];
              a[j + 1] = temp;
            }
          }
        }
        return a;
      }
    },
    merge_sort: {
      name: 'Merge Sort (O(N log N))',
      scales: [200, 1000, 4000, 12000, 30000],
      fn: (arr) => {
        const a = [...arr];
        const tmp = new Array(a.length);
        function sort(lo, hi) {
          if (hi - lo <= 1) return;
          const mid = (lo + hi) >> 1;
          sort(lo, mid);
          sort(mid, hi);
          let i = lo, j = mid, k = lo;
          while (i < mid && j < hi) tmp[k++] = a[i] < a[j] ? a[i++] : a[j++];
          while (i < mid) tmp[k++] = a[i++];
          while (j < hi) tmp[k++] = a[j++];
          for (let t = lo; t < hi; t++) a[t] = tmp[t];
        }
        sort(0, a.length);
        return a;
      }
    },
    linear_search: {
      name: 'Linear Search (O(N))',
      scales: [500, 2000, 8000, 30000, 100000],
      fn: (arr) => {
        let count = 0;
        for (let i = 0; i < arr.length; i++) {
          if (arr[i] === -9999) count++;
        }
        return count;
      }
    },
    binary_lookup: {
      name: 'Binary Search (O(log N))',
      scales: [500, 2000, 8000, 30000, 100000],
      fn: (arr) => {
        let low = 0, high = arr.length - 1;
        while (low <= high) {
          const mid = (low + high) >> 1;
          if (arr[mid] === -9999) return mid;
          low = mid + 1;
        }
        return -1;
      }
    },
    fib_naive: {
      name: 'Naive Fibonacci (O(2^N))',
      scales: [10, 14, 18, 22, 26],
      fn: (n) => {
        function fib(k) {
          return k <= 1 ? k : fib(k - 1) + fib(k - 2);
        }
        return fib(n);
      }
    }
  };

  async function runEmpiricalBenchmark() {
    isBenchmarking = true;
    benchmarkPoints = [];
    profileResult = null;

    const algo = algorithms[selectedAlgorithm];
    const testScales = algo.scales;
    const targetAlgo = algo.fn;
    const isFib = selectedAlgorithm === 'fib_naive';

    for (const n of testScales) {
      // Generate pseudo-random array of size N (fib uses N directly)
      const input = isFib ? n : Array.from({ length: n }, () => Math.floor(Math.random() * 10000));

      const tStart = performance.now();
      targetAlgo(input);
      const elapsed = performance.now() - tStart;

      benchmarkPoints.push({ n, time_ms: elapsed });
      // Small tick delay to allow UI to render
      await new Promise(r => setTimeout(r, 40));
    }

    profileResult = fitBigOComplexity(benchmarkPoints);
    await vault.recordBenchmarkRun('algo_' + selectedAlgorithm, {
      algorithm: selectedAlgorithm,
      points: benchmarkPoints,
      result: profileResult
    });
    await loadHistory();

    isBenchmarking = false;
  }
</script>

<div class="profiler-card">
  <div class="card-header">
    <h3>Deterministic Algorithmic Big-O Profiler</h3>
    <p>Ordinary Least Squares regression across empirical wall-clock metrics.</p>
  </div>

  <div class="profiler-controls">
    <select bind:value={selectedAlgorithm} class="algo-select" disabled={isBenchmarking}>
      {#each Object.entries(algorithms) as [key, val]}
        <option value={key}>{val.name}</option>
      {/each}
    </select>
    <button class="run-bench-btn" onclick={runEmpiricalBenchmark} disabled={isBenchmarking}>
      {isBenchmarking ? 'Profiling...' : '▶ Run Big-O Test Harness'}
    </button>
  </div>

  {#if profileResult}
    <div class="result-banner">
      <div class="complexity-badge">
        <span class="label">Empirical Complexity:</span>
        <span class="value">{profileResult.predicted_complexity}</span>
      </div>
      <div class="confidence-badge">
        <span class="label">Confidence (R²):</span>
        <span class="value">{profileResult.r_squared}</span>
      </div>
    </div>

    <!-- Candidate Model Fit Breakdown -->
    <div class="model-fits-table">
      <h4>Candidate Curve Correlations:</h4>
      <div class="fits-grid">
        {#each Object.entries(profileResult.model_fits) as [model, r2]}
          <div class="fit-cell {model === profileResult.predicted_complexity ? 'best-fit' : ''}">
            <span class="model-name">{model}</span>
            <span class="model-r2">{r2}</span>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Data Points Table -->
  <div class="bench-points">
    <h4>Empirical Measurement Vectors:</h4>
    <table class="data-table">
      <thead>
        <tr>
          <th>Input Size (N)</th>
          <th>Wall-Clock Time (ms)</th>
        </tr>
      </thead>
      <tbody>
        {#each benchmarkPoints as pt}
          <tr>
            <td>{pt.n}</td>
            <td>{pt.time_ms.toFixed(4)} ms</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <!-- Persisted Run History -->
  {#if runHistory.length > 0}
    <div class="history-section">
      <h4>Vault Run History (latest {runHistory.length}):</h4>
      <table class="data-table">
        <thead>
          <tr>
            <th>Algorithm</th>
            <th>Predicted</th>
            <th>R²</th>
            <th>When</th>
          </tr>
        </thead>
        <tbody>
          {#each runHistory as run}
            <tr>
              <td>{run.benchmarkData?.algorithm || run.snippetId}</td>
              <td>{run.benchmarkData?.result?.predicted_complexity || '—'}</td>
              <td>{run.benchmarkData?.result?.r_squared ?? '—'}</td>
              <td>{new Date(run.timestamp).toLocaleTimeString()}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>

<style>
  .profiler-card {
    height: 100%;
    overflow-y: auto;
    padding: 24px;
    background: rgba(13, 17, 23, 0.95);
    color: #e6edf3;
  }

  .card-header h3 {
    margin: 0 0 6px 0;
    font-size: 18px;
    color: #58a6ff;
  }
  .card-header p {
    margin: 0 0 20px 0;
    font-size: 13px;
    opacity: 0.6;
  }

  .profiler-controls {
    display: flex;
    gap: 12px;
    margin-bottom: 24px;
  }

  .algo-select {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #fff;
    padding: 8px 14px;
    border-radius: 8px;
    font-size: 13px;
  }

  .run-bench-btn {
    background: #1f6feb;
    border: none;
    color: #fff;
    padding: 8px 18px;
    border-radius: 8px;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
  }

  .run-bench-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .result-banner {
    display: flex;
    gap: 20px;
    background: rgba(56, 139, 253, 0.15);
    border: 1px solid rgba(56, 139, 253, 0.4);
    padding: 16px;
    border-radius: 10px;
    margin-bottom: 24px;
  }

  .complexity-badge .value {
    display: block;
    font-size: 24px;
    font-weight: 800;
    color: #58a6ff;
    font-family: 'Fira Code', monospace;
  }

  .confidence-badge .value {
    display: block;
    font-size: 24px;
    font-weight: 800;
    color: #3fb950;
    font-family: 'Fira Code', monospace;
  }

  .fits-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: 10px;
    margin-top: 10px;
  }

  .fit-cell {
    background: rgba(255, 255, 255, 0.05);
    padding: 10px;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .fit-cell.best-fit {
    background: rgba(63, 185, 80, 0.2);
    border: 1px solid #3fb950;
  }

  .model-name {
    font-size: 12px;
    font-family: 'Fira Code', monospace;
    opacity: 0.8;
  }
  .model-r2 {
    font-size: 14px;
    font-weight: 700;
  }

  .data-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 10px;
    font-family: 'Fira Code', monospace;
    font-size: 12px;
  }

  .data-table th, .data-table td {
    border: 1px solid rgba(255, 255, 255, 0.1);
    padding: 8px 12px;
    text-align: left;
  }
  .data-table th {
    background: rgba(255, 255, 255, 0.05);
  }

  .history-section {
    margin-top: 24px;
  }

  .history-section h4 {
    margin: 0 0 4px 0;
    font-size: 13px;
    color: #8b949e;
  }
</style>
