/**
 * Per-user + per-role persistent offline storage using native IndexedDB
 * with automatic localStorage fallback and explicit logout cleanup.
 *
 * Strictly separates:
 * - read snapshots (cached API GET responses, read-only)
 * - local unsaved drafts (explicitly flagged, never auto-submitted)
 */

export interface CachedSnapshot<T = unknown> {
  compoundKey: string;
  scope: string;
  key: string;
  data: T;
  fetchedAt: number;
  schemaVersion: number;
}

export interface LocalDraft<T = unknown> {
  compoundKey: string;
  scope: string;
  key: string;
  data: T;
  updatedAt: number;
  label?: string;
}

const DB_NAME = 'providence_pwa_offline_v1';
const DB_VERSION = 1;
const SNAPSHOTS_STORE = 'snapshots';
const DRAFTS_STORE = 'drafts';
const SCHEMA_VERSION = 1;

const LAST_SYNC_PREFIX = 'providence_last_sync:';
const FB_SNAPSHOT_PREFIX = 'prv_snap_fb:';
const FB_DRAFT_PREFIX = 'prv_draft_fb:';
const MAX_LOCALSTORAGE_FALLBACK_CHARS = 120_000;

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memorySnapshots = new Map<string, CachedSnapshot<unknown>>();
const memoryDrafts = new Map<string, LocalDraft<unknown>>();

export function getCurrentAuthScope(): string | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
  try {
    const token = localStorage.getItem('providence_auth_token');
    const userRaw = localStorage.getItem('providence_auth_user');
    if (!token || !userRaw) return null;
    const parsed = JSON.parse(userRaw) as {
      id?: number | string;
      role?: string | { name?: string };
    };
    const uid = parsed?.id;
    if (uid === undefined || uid === null || uid === '') return null;
    const roleRaw =
      localStorage.getItem('providence_active_role') ||
      (typeof parsed.role === 'string' ? parsed.role : parsed.role?.name) ||
      'user';
    return `${String(uid)}:${String(roleRaw).toLowerCase()}`;
  } catch {
    return null;
  }
}

export function getCurrentUserId(): string | null {
  const scope = getCurrentAuthScope();
  if (!scope) return null;
  const idx = scope.indexOf(':');
  return idx > 0 ? scope.slice(0, idx) : scope;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SNAPSHOTS_STORE)) {
          const store = db.createObjectStore(SNAPSHOTS_STORE, { keyPath: 'compoundKey' });
          store.createIndex('by_scope', 'scope', { unique: false });
        }
        if (!db.objectStoreNames.contains(DRAFTS_STORE)) {
          const store = db.createObjectStore(DRAFTS_STORE, { keyPath: 'compoundKey' });
          store.createIndex('by_scope', 'scope', { unique: false });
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
      req.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
      req.onblocked = () => {
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function makeCompoundKey(scope: string, key: string): string {
  return `${scope}::${key}`;
}

function idbGet<T>(storeName: string, compoundKey: string): Promise<T | null> {
  return openDb().then((db) => {
    if (!db) return null;
    return new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.get(compoundKey);
        req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  });
}

function idbPut<T>(storeName: string, value: T): Promise<boolean> {
  return openDb().then((db) => {
    if (!db) return false;
    return new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        store.put(value);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  });
}

function idbDelete(storeName: string, compoundKey: string): Promise<void> {
  return openDb().then((db) => {
    if (!db) return;
    return new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(compoundKey);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  });
}

function idbClearByScope(storeName: string, scopePrefix?: string | null): Promise<void> {
  return openDb().then((db) => {
    if (!db) return;
    return new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        if (!scopePrefix) {
          store.clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          return;
        }
        const req = store.openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) return;
          const val = cursor.value as { scope?: string };
          if (val?.scope === scopePrefix || val?.scope?.startsWith(`${scopePrefix}:`)) {
            cursor.delete();
          }
          cursor.continue();
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  });
}

export function getLastSyncAt(scopeOverride?: string | null): number | null {
  const scope = scopeOverride ?? getCurrentAuthScope();
  if (!scope || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${LAST_SYNC_PREFIX}${scope}`);
    if (!raw) return null;
    const ts = Number(raw);
    return Number.isFinite(ts) && ts > 0 ? ts : null;
  } catch {
    return null;
  }
}

export function setLastSyncAt(ts: number = Date.now(), scopeOverride?: string | null): number | null {
  const scope = scopeOverride ?? getCurrentAuthScope();
  if (!scope || typeof localStorage === 'undefined') return null;
  try {
    localStorage.setItem(`${LAST_SYNC_PREFIX}${scope}`, String(ts));
  } catch {
    // ignore quota errors
  }
  return ts;
}

export async function setCachedSnapshot<T>(
  key: string,
  data: T,
  scopeOverride?: string | null
): Promise<CachedSnapshot<T> | null> {
  const scope = scopeOverride ?? getCurrentAuthScope();
  if (!scope || data === undefined) return null;

  const entry: CachedSnapshot<T> = {
    compoundKey: makeCompoundKey(scope, key),
    scope,
    key,
    data,
    fetchedAt: Date.now(),
    schemaVersion: SCHEMA_VERSION,
  };

  memorySnapshots.set(entry.compoundKey, entry);
  setLastSyncAt(entry.fetchedAt, scope);

  const savedInIdb = await idbPut(SNAPSHOTS_STORE, entry);
  if (!savedInIdb && typeof localStorage !== 'undefined') {
    try {
      const serialized = JSON.stringify(entry);
      if (serialized.length <= MAX_LOCALSTORAGE_FALLBACK_CHARS) {
        localStorage.setItem(`${FB_SNAPSHOT_PREFIX}${entry.compoundKey}`, serialized);
      }
    } catch {
      // ignore quota
    }
  }
  return entry;
}

export async function getCachedSnapshot<T>(
  key: string,
  scopeOverride?: string | null
): Promise<CachedSnapshot<T> | null> {
  const scope = scopeOverride ?? getCurrentAuthScope();
  if (!scope) return null;
  const compoundKey = makeCompoundKey(scope, key);

  const mem = memorySnapshots.get(compoundKey) as CachedSnapshot<T> | undefined;
  if (mem && mem.scope === scope && mem.schemaVersion === SCHEMA_VERSION) {
    return mem;
  }

  const fromIdb = await idbGet<CachedSnapshot<T>>(SNAPSHOTS_STORE, compoundKey);
  if (fromIdb && fromIdb.scope === scope && fromIdb.schemaVersion === SCHEMA_VERSION) {
    memorySnapshots.set(compoundKey, fromIdb);
    return fromIdb;
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(`${FB_SNAPSHOT_PREFIX}${compoundKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedSnapshot<T>;
        if (parsed && parsed.scope === scope && parsed.schemaVersion === SCHEMA_VERSION) {
          memorySnapshots.set(compoundKey, parsed);
          return parsed;
        }
      }
    } catch {
      // ignore malformed fallback
    }
  }

  return null;
}

export async function saveDraft<T>(
  key: string,
  data: T,
  label?: string,
  scopeOverride?: string | null
): Promise<LocalDraft<T> | null> {
  const scope = scopeOverride ?? getCurrentAuthScope();
  if (!scope) return null;

  const draft: LocalDraft<T> = {
    compoundKey: makeCompoundKey(scope, key),
    scope,
    key,
    data,
    updatedAt: Date.now(),
    label,
  };

  memoryDrafts.set(draft.compoundKey, draft);

  const savedInIdb = await idbPut(DRAFTS_STORE, draft);
  if (typeof localStorage !== 'undefined') {
    try {
      const serialized = JSON.stringify(draft);
      if (!savedInIdb || serialized.length <= MAX_LOCALSTORAGE_FALLBACK_CHARS) {
        localStorage.setItem(`${FB_DRAFT_PREFIX}${draft.compoundKey}`, serialized);
      }
    } catch {
      // ignore quota
    }
  }
  return draft;
}

export async function loadDraft<T>(
  key: string,
  scopeOverride?: string | null
): Promise<LocalDraft<T> | null> {
  const scope = scopeOverride ?? getCurrentAuthScope();
  if (!scope) return null;
  const compoundKey = makeCompoundKey(scope, key);

  const mem = memoryDrafts.get(compoundKey) as LocalDraft<T> | undefined;
  if (mem && mem.scope === scope) {
    return mem;
  }

  const fromIdb = await idbGet<LocalDraft<T>>(DRAFTS_STORE, compoundKey);
  if (fromIdb && fromIdb.scope === scope) {
    memoryDrafts.set(compoundKey, fromIdb);
    return fromIdb;
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(`${FB_DRAFT_PREFIX}${compoundKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalDraft<T>;
        if (parsed && parsed.scope === scope) {
          memoryDrafts.set(compoundKey, parsed);
          return parsed;
        }
      }
    } catch {
      // ignore
    }
  }

  return null;
}

export async function clearDraft(key: string, scopeOverride?: string | null): Promise<void> {
  const scope = scopeOverride ?? getCurrentAuthScope();
  if (!scope) return;
  const compoundKey = makeCompoundKey(scope, key);

  memoryDrafts.delete(compoundKey);
  await idbDelete(DRAFTS_STORE, compoundKey);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(`${FB_DRAFT_PREFIX}${compoundKey}`);
    } catch {
      // ignore
    }
  }
}

export async function countStoredEntries(): Promise<{ snapshots: number; drafts: number }> {
  let snapshots = memorySnapshots.size;
  let drafts = memoryDrafts.size;
  const db = await openDb();
  if (!db) return { snapshots, drafts };

  const countStore = (storeName: string) =>
    new Promise<number>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).count();
        req.onsuccess = () => resolve(req.result || 0);
        req.onerror = () => resolve(0);
      } catch {
        resolve(0);
      }
    });

  [snapshots, drafts] = await Promise.all([
    countStore(SNAPSHOTS_STORE),
    countStore(DRAFTS_STORE),
  ]);
  return { snapshots, drafts };
}

/**
 * Clears cached snapshots and optionally local drafts.
 * Called on explicit logout (wipes all user-cached data) and session invalidation (401).
 */
export async function clearUserOfflineData(options?: {
  clearDrafts?: boolean;
  allUsers?: boolean;
}): Promise<void> {
  const clearDrafts = options?.clearDrafts ?? true;
  const allUsers = options?.allUsers ?? true;
  const userIdPrefix = allUsers ? null : getCurrentUserId();

  if (allUsers || !userIdPrefix) {
    memorySnapshots.clear();
    if (clearDrafts) memoryDrafts.clear();
  } else {
    for (const key of memorySnapshots.keys()) {
      if (key.startsWith(`${userIdPrefix}:`)) memorySnapshots.delete(key);
    }
    if (clearDrafts) {
      for (const key of memoryDrafts.keys()) {
        if (key.startsWith(`${userIdPrefix}:`)) memoryDrafts.delete(key);
      }
    }
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const keysToDelete: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (!k) continue;
        const matchesUser =
          allUsers ||
          !userIdPrefix ||
          k.includes(`:${userIdPrefix}:`);
        if (!matchesUser) continue;

        if (k.startsWith(LAST_SYNC_PREFIX) || k.startsWith(FB_SNAPSHOT_PREFIX)) {
          keysToDelete.push(k);
        } else if (clearDrafts && k.startsWith(FB_DRAFT_PREFIX)) {
          keysToDelete.push(k);
        }
      }
      keysToDelete.forEach((k) => localStorage.removeItem(k));
      if (allUsers && clearDrafts) {
        localStorage.removeItem('providence_pwa_database_v3');
      }
    } catch {
      // ignore
    }
  }

  await idbClearByScope(SNAPSHOTS_STORE, allUsers ? null : userIdPrefix);
  if (clearDrafts) {
    await idbClearByScope(DRAFTS_STORE, allUsers ? null : userIdPrefix);
  }
}
