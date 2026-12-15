(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  const DB_NAME = 'mathpad_local_db';
  const DB_VERSION = 1;
  const STORE_WORK = 'work_entries';
  const PREFS_KEY = 'mathpad_prefs_v1';
  const FALLBACK_KEY = 'mathpad_work_fallback_v1';

  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }

      try {
        const req = global.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_WORK)) {
            db.createObjectStore(STORE_WORK, { keyPath: 'questionId' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
      } catch (err) {
        reject(err);
      }
    });

    return dbPromise;
  }

  function readFallbackMap() {
    try {
      const raw = global.localStorage.getItem(FALLBACK_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function writeFallbackMap(map) {
    try {
      global.localStorage.setItem(FALLBACK_KEY, JSON.stringify(map));
    } catch (err) {
      console.warn('localStorage fallback write failed:', err);
    }
  }

  async function saveWork(entry) {
    const record = Object.assign({}, entry, { updatedAt: Date.now() });
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_WORK, 'readwrite');
        tx.objectStore(STORE_WORK).put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const map = readFallbackMap();
      map[record.questionId] = record;
      writeFallbackMap(map);
      return record;
    }
  }

  async function getWork(questionId) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_WORK, 'readonly');
        const req = tx.objectStore(STORE_WORK).get(questionId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      const map = readFallbackMap();
      return map[questionId] || null;
    }
  }

  async function getAllWork() {
    try {
      const db = await openDb();
      const rows = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_WORK, 'readonly');
        const req = tx.objectStore(STORE_WORK).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      return rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } catch {
      const map = readFallbackMap();
      return Object.values(map).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }
  }

  async function deleteWork(questionId) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_WORK, 'readwrite');
        tx.objectStore(STORE_WORK).delete(questionId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const map = readFallbackMap();
      delete map[questionId];
      writeFallbackMap(map);
    }
  }

  function getPrefs() {
    const defaults = {
      palmReject: true,
      paperStyle: 'grid',
      color: '#1E293B',
      size: 3.8
    };
    try {
      const raw = global.localStorage.getItem(PREFS_KEY);
      return raw ? Object.assign(defaults, JSON.parse(raw)) : defaults;
    } catch {
      return defaults;
    }
  }

  function savePrefs(partial) {
    const next = Object.assign(getPrefs(), partial);
    try {
      global.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors for preferences
    }
    return next;
  }

  MathPad.Storage = {
    saveWork,
    getWork,
    getAllWork,
    deleteWork,
    getPrefs,
    savePrefs
  };
})(window);
