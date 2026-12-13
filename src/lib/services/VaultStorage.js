/**
 * CODE-ATELIER IndexedDB Storage Engine
 * Strictly 5 Object Stores: snippets, revisions, collections, benchmark_runs, share_packs
 */

const DB_NAME = 'code_atelier_db';
const DB_VERSION = 1;

class VaultStorage {
  constructor() {
    /** @type {IDBDatabase | null} */
    this.db = null;
    this.initPromise = this._init();
  }

  async _init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Store 1: snippets
        if (!db.objectStoreNames.contains('snippets')) {
          const s = db.createObjectStore('snippets', { keyPath: 'id' });
          s.createIndex('updatedAt', 'updatedAt', { unique: false });
          s.createIndex('language', 'language', { unique: false });
        }

        // Store 2: revisions
        if (!db.objectStoreNames.contains('revisions')) {
          const r = db.createObjectStore('revisions', { keyPath: 'revisionId' });
          r.createIndex('snippetId', 'snippetId', { unique: false });
          r.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Store 3: collections
        if (!db.objectStoreNames.contains('collections')) {
          const c = db.createObjectStore('collections', { keyPath: 'id' });
          c.createIndex('name', 'name', { unique: true });
        }

        // Store 4: benchmark_runs
        if (!db.objectStoreNames.contains('benchmark_runs')) {
          const b = db.createObjectStore('benchmark_runs', { keyPath: 'runId' });
          b.createIndex('snippetId', 'snippetId', { unique: false });
          b.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Store 5: share_packs
        if (!db.objectStoreNames.contains('share_packs')) {
          const p = db.createObjectStore('share_packs', { keyPath: 'packId' });
          p.createIndex('hash', 'hash', { unique: true });
        }
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onerror = () => reject(request.error);
    });
  }

  async saveSnippet(snippet) {
    await this.initPromise;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('snippets', 'readwrite');
      const store = tx.objectStore('snippets');
      snippet.updatedAt = Date.now();
      const req = store.put(snippet);
      req.onsuccess = () => resolve(snippet);
      req.onerror = () => reject(req.error);
    });
  }

  async getAllSnippets() {
    await this.initPromise;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('snippets', 'readonly');
      const store = tx.objectStore('snippets');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async recordRevision(snippetId, codePayload) {
    await this.initPromise;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('revisions', 'readwrite');
      const store = tx.objectStore('revisions');
      const entry = {
        revisionId: 'rev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        snippetId,
        payload: codePayload,
        timestamp: Date.now()
      };
      const req = store.put(entry);
      req.onsuccess = () => resolve(entry);
      req.onerror = () => reject(req.error);
    });
  }

  async recordBenchmarkRun(snippetId, benchmarkData) {
    await this.initPromise;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('benchmark_runs', 'readwrite');
      const store = tx.objectStore('benchmark_runs');
      const entry = {
        runId: 'bench_' + Date.now(),
        snippetId,
        benchmarkData,
        timestamp: Date.now()
      };
      const req = store.put(entry);
      req.onsuccess = () => resolve(entry);
      req.onerror = () => reject(req.error);
    });
  }

  async storeSharePack(packId, hash, encodedData) {
    await this.initPromise;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('share_packs', 'readwrite');
      const store = tx.objectStore('share_packs');
      const entry = { packId, hash, encodedData, created: Date.now() };
      const req = store.put(entry);
      req.onsuccess = () => resolve(entry);
      req.onerror = () => reject(req.error);
    });
  }
}

export const vault = new VaultStorage();
