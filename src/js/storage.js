(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  const DB_NAME = 'mathpad_local_db';
  const DB_VERSION = 3;
  const STORE_WORK = 'work_entries';
  const STORE_SESSIONS = 'sessions';
  const STORE_PROFILES = 'profiles';
  const STORE_CUSTOM_QUESTIONS = 'custom_questions';

  const PREFS_KEY = 'mathpad_prefs_v1';
  const FALLBACK_WORK_KEY = 'mathpad_work_fallback_v1';
  const FALLBACK_SESSIONS_KEY = 'mathpad_sessions_fallback_v1';
  const FALLBACK_PROFILES_KEY = 'mathpad_profiles_fallback_v1';
  const FALLBACK_CUSTOM_KEY = 'mathpad_custom_questions_fallback_v1';

  const DEFAULT_PROFILES = [
    {
      id: 'profile_default_g4',
      name: '4th Grader',
      grade: '4',
      avatar: '🚀',
      color: '#2563EB',
      difficulty: 'standard',
      dailyCount: 8,
      enabledTopics: [
        'g4-add-sub',
        'g4-mult',
        'g4-long-div',
        'g4-place-value',
        'g4-fractions',
        'g4-area-perimeter'
      ],
      includeCustomQuestions: true,
      maxCustomPerSession: 2,
      createdAt: 1
    },
    {
      id: 'profile_default_g5',
      name: '5th Grader',
      grade: '5',
      avatar: '🦉',
      color: '#7C3AED',
      difficulty: 'standard',
      dailyCount: 8,
      enabledTopics: [
        'g5-mult-div',
        'g5-fractions',
        'g5-decimals',
        'g5-pemdas',
        'g5-volume',
        'g5-word-problems'
      ],
      includeCustomQuestions: true,
      maxCustomPerSession: 2,
      createdAt: 2
    }
  ];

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
          const tx = event.target.transaction;

          if (!db.objectStoreNames.contains(STORE_WORK)) {
            const workStore = db.createObjectStore(STORE_WORK, { keyPath: 'questionId' });
            workStore.createIndex('sessionId', 'sessionId', { unique: false });
            workStore.createIndex('profileId', 'profileId', { unique: false });
          } else {
            const workStore = tx.objectStore(STORE_WORK);
            if (!workStore.indexNames.contains('sessionId')) {
              workStore.createIndex('sessionId', 'sessionId', { unique: false });
            }
            if (!workStore.indexNames.contains('profileId')) {
              workStore.createIndex('profileId', 'profileId', { unique: false });
            }
          }

          if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
            const sessStore = db.createObjectStore(STORE_SESSIONS, { keyPath: 'id' });
            sessStore.createIndex('profileId', 'profileId', { unique: false });
          } else {
            const sessStore = tx.objectStore(STORE_SESSIONS);
            if (!sessStore.indexNames.contains('profileId')) {
              sessStore.createIndex('profileId', 'profileId', { unique: false });
            }
          }

          if (!db.objectStoreNames.contains(STORE_PROFILES)) {
            db.createObjectStore(STORE_PROFILES, { keyPath: 'id' });
          }

          if (!db.objectStoreNames.contains(STORE_CUSTOM_QUESTIONS)) {
            db.createObjectStore(STORE_CUSTOM_QUESTIONS, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => {
            db.close();
            dbPromise = null;
          };
          resolve(db);
        };
        req.onblocked = () => {
          dbPromise = null;
          reject(new Error('IndexedDB upgrade blocked by another open tab'));
        };
        req.onerror = () => {
          dbPromise = null;
          reject(req.error || new Error('IndexedDB open failed'));
        };
      } catch (err) {
        reject(err);
      }
    });

    return dbPromise;
  }

  function readFallbackMap(key) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function writeFallbackMap(key, map) {
    try {
      global.localStorage.setItem(key, JSON.stringify(map));
    } catch (err) {
      console.warn('localStorage fallback write failed:', err);
    }
  }

  async function idbPut(storeName, fallbackKey, idField, record) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const map = readFallbackMap(fallbackKey);
      map[record[idField]] = record;
      writeFallbackMap(fallbackKey, map);
      return record;
    }
  }

  async function idbGet(storeName, fallbackKey, id) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      const map = readFallbackMap(fallbackKey);
      return map[id] || null;
    }
  }

  async function idbGetAll(storeName, fallbackKey) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      const map = readFallbackMap(fallbackKey);
      return Object.values(map);
    }
  }

  async function idbDelete(storeName, fallbackKey, id) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const map = readFallbackMap(fallbackKey);
      delete map[id];
      writeFallbackMap(fallbackKey, map);
    }
  }

  // ---- Work Entries (strokes + PNG snapshots per question) ----

  async function saveWork(entry) {
    const record = Object.assign({}, entry, { updatedAt: Date.now() });
    return await idbPut(STORE_WORK, FALLBACK_WORK_KEY, 'questionId', record);
  }

  async function getWork(questionId) {
    return await idbGet(STORE_WORK, FALLBACK_WORK_KEY, questionId);
  }

  async function getAllWork(profileId) {
    const rows = await idbGetAll(STORE_WORK, FALLBACK_WORK_KEY);
    const filtered = profileId && profileId !== 'all'
      ? rows.filter((r) => r.profileId === profileId)
      : rows;
    return filtered.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  async function getWorkBySession(sessionId) {
    if (!sessionId) return [];
    try {
      const db = await openDb();
      const rows = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_WORK, 'readonly');
        const store = tx.objectStore(STORE_WORK);
        if (store.indexNames.contains('sessionId')) {
          const req = store.index('sessionId').getAll(sessionId);
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        } else {
          const req = store.getAll();
          req.onsuccess = () => resolve((req.result || []).filter((r) => r.sessionId === sessionId));
          req.onerror = () => reject(req.error);
        }
      });
      return rows;
    } catch {
      const map = readFallbackMap(FALLBACK_WORK_KEY);
      return Object.values(map).filter((r) => r.sessionId === sessionId);
    }
  }

  async function deleteWork(questionId) {
    return await idbDelete(STORE_WORK, FALLBACK_WORK_KEY, questionId);
  }

  // ---- Practice Sessions ----

  async function saveSession(session) {
    const record = Object.assign({}, session, { updatedAt: Date.now() });
    return await idbPut(STORE_SESSIONS, FALLBACK_SESSIONS_KEY, 'id', record);
  }

  async function getSession(sessionId) {
    return await idbGet(STORE_SESSIONS, FALLBACK_SESSIONS_KEY, sessionId);
  }

  async function getAllSessions(profileId) {
    const rows = await idbGetAll(STORE_SESSIONS, FALLBACK_SESSIONS_KEY);
    const filtered = profileId && profileId !== 'all'
      ? rows.filter((r) => r.profileId === profileId)
      : rows;
    return filtered.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
  }

  async function deleteSession(sessionId, deleteWorkEntries) {
    if (deleteWorkEntries) {
      const entries = await getWorkBySession(sessionId);
      for (let i = 0; i < entries.length; i++) {
        await deleteWork(entries[i].questionId);
      }
    }
    return await idbDelete(STORE_SESSIONS, FALLBACK_SESSIONS_KEY, sessionId);
  }

  // ---- Child Profiles ----

  async function getAllProfiles() {
    let rows = await idbGetAll(STORE_PROFILES, FALLBACK_PROFILES_KEY);
    if (!rows.length) {
      for (let i = 0; i < DEFAULT_PROFILES.length; i++) {
        const seed = Object.assign({}, DEFAULT_PROFILES[i], {
          enabledTopics: DEFAULT_PROFILES[i].enabledTopics.slice(),
          updatedAt: Date.now()
        });
        await idbPut(STORE_PROFILES, FALLBACK_PROFILES_KEY, 'id', seed);
        rows.push(seed);
      }
    }
    return rows.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }

  async function getProfile(profileId) {
    if (!profileId) return null;
    return await idbGet(STORE_PROFILES, FALLBACK_PROFILES_KEY, profileId);
  }

  async function saveProfile(profile) {
    const now = Date.now();
    const id = (profile && profile.id) || `profile_${now}_${Math.random().toString(36).slice(2, 6)}`;
    const createdAt = (profile && profile.createdAt) || now;
    const record = Object.assign(
      {
        name: 'Student',
        grade: '4',
        avatar: '🚀',
        color: '#2563EB',
        difficulty: 'standard',
        dailyCount: 8,
        enabledTopics: [],
        focusSubskills: [],
        includeCustomQuestions: true,
        maxCustomPerSession: 2
      },
      profile,
      { id, createdAt, updatedAt: now }
    );
    return await idbPut(STORE_PROFILES, FALLBACK_PROFILES_KEY, 'id', record);
  }

  async function deleteProfile(profileId) {
    return await idbDelete(STORE_PROFILES, FALLBACK_PROFILES_KEY, profileId);
  }

  // ---- Parent-Authored Custom Questions ----

  async function getAllCustomQuestions() {
    const rows = await idbGetAll(STORE_CUSTOM_QUESTIONS, FALLBACK_CUSTOM_KEY);
    return rows.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
  }

  async function getCustomQuestionsForProfile(profile) {
    const all = await getAllCustomQuestions();
    if (!profile) return all.filter((q) => q.enabled !== false);
    return all.filter((q) => {
      if (q.enabled === false) return false;
      if (q.profileId && q.profileId !== 'all') {
        return q.profileId === profile.id;
      }
      if (q.grade && q.grade !== 'all' && profile.grade !== 'all') {
        return String(q.grade) === String(profile.grade);
      }
      return true;
    });
  }

  async function saveCustomQuestion(item) {
    const now = Date.now();
    const id = (item && item.id) || `custom_${now}_${Math.random().toString(36).slice(2, 6)}`;
    const createdAt = (item && item.createdAt) || now;
    const record = Object.assign(
      {
        grade: '4',
        profileId: 'all',
        topic: 'Custom Problem',
        promptText: '',
        answerType: 'integer',
        expectedAnswerRaw: '',
        answer: null,
        displayAnswer: '',
        hint: '',
        units: [],
        enabled: true
      },
      item,
      { id, createdAt, updatedAt: now }
    );
    return await idbPut(STORE_CUSTOM_QUESTIONS, FALLBACK_CUSTOM_KEY, 'id', record);
  }

  async function deleteCustomQuestion(questionId) {
    return await idbDelete(STORE_CUSTOM_QUESTIONS, FALLBACK_CUSTOM_KEY, questionId);
  }

  // ---- Preferences & Parent PIN ----

  function getPrefs() {
    const defaults = {
      palmReject: true,
      paperStyle: 'grid',
      color: '#1E293B',
      size: 3.8,
      lastGrade: '4',
      lastCount: 8,
      lastTopics: null,
      activeSessionId: null,
      activeProfileId: null,
      activeSessionByProfile: {},
      parentPin: '1234',
      parentPinCustomized: false
    };
    try {
      const raw = global.localStorage.getItem(PREFS_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return Object.assign(defaults, parsed, {
        activeSessionByProfile: Object.assign({}, parsed.activeSessionByProfile || {})
      });
    } catch {
      return defaults;
    }
  }

  function savePrefs(partial) {
    const current = getPrefs();
    const next = Object.assign({}, current, partial);
    if (partial && partial.activeSessionByProfile) {
      next.activeSessionByProfile = Object.assign(
        {},
        current.activeSessionByProfile,
        partial.activeSessionByProfile
      );
    }
    try {
      global.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors for preferences
    }
    return next;
  }

  function verifyParentPin(inputPin) {
    const prefs = getPrefs();
    return String(inputPin || '').trim() === String(prefs.parentPin || '1234');
  }

  function setParentPin(newPin) {
    const clean = String(newPin || '').replace(/\D/g, '').slice(0, 6);
    if (clean.length < 4) return false;
    savePrefs({ parentPin: clean, parentPinCustomized: true });
    return true;
  }

  MathPad.Storage = {
    DEFAULT_PROFILES,
    saveWork,
    getWork,
    getAllWork,
    getWorkBySession,
    deleteWork,
    saveSession,
    getSession,
    getAllSessions,
    deleteSession,
    getAllProfiles,
    getProfile,
    saveProfile,
    deleteProfile,
    getAllCustomQuestions,
    getCustomQuestionsForProfile,
    saveCustomQuestion,
    deleteCustomQuestion,
    getPrefs,
    savePrefs,
    verifyParentPin,
    setParentPin
  };
})(window);
