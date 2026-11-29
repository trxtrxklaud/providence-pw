import { useEffect, useState } from 'react';
import { api } from '@/services/api';
import {
  getCurrentAuthScope,
  getCurrentUserId,
  setLastSyncAt,
} from './offlineStorage';
import {
  isBrowserOnline,
  isNetworkOfflineError,
  isOfflineActionError,
  isTabVisible,
  notifyLastSyncUpdated,
  subscribeReconnect,
} from './networkState';
import { invalidateCacheForMutation } from './requestCache';

export type SyncOperationType = 'attendance' | 'homework_create' | 'homework_update';
export type SyncItemStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export interface OfflineSyncItem {
  clientOperationId: string;
  idempotencyKey: string;
  userId: string;
  scope: string;
  operationType: SyncOperationType;
  title: string;
  sectionId: number;
  targetDate?: string;
  homeworkId?: number;
  payload: Record<string, unknown>;
  status: SyncItemStatus;
  savedOfflineAt: number;
  lastAttemptAt: number | null;
  syncedAt: number | null;
  errorMessage: string | null;
  retryCount: number;
  serverRecordId?: number | null;
}

export const SYNC_STATUS_LABELS = {
  pending: 'محفوظ محلياً - في انتظار المزامنة',
  syncing: 'جارٍ المزامنة تلقائياً...',
  synced: 'تمت المزامنة',
  failed: 'فشلت المزامنة - محفوظ محلياً وستُعاد المحاولة تلقائياً',
} as const;

export const OFFLINE_SYNC_COMPLETED_EVENT = 'providence:offline-synced';

export class OfflineSyncForbiddenError extends Error {
  readonly code = 'OFFLINE_SYNC_FORBIDDEN';

  constructor(message = 'هذه العملية غير مسموح بمزامنتها دون اتصال (العمليات المالية والحذف النهائي ممنوعة).') {
    super(message);
    this.name = 'OfflineSyncForbiddenError';
  }
}

const ALLOWED_OPERATION_TYPES = new Set<string>([
  'attendance',
  'homework_create',
  'homework_update',
]);

const FORBIDDEN_URL_TOKENS = [
  'payment',
  'cash',
  'fee',
  'salary',
  'expense',
  'advance',
  'withdrawal',
  'waiver',
  'discount',
  'collect',
  'treasury',
  '/results',
];

export function assertAllowedOfflineSync(
  operationType: string,
  method?: string,
  url?: string
): void {
  const normalizedType = String(operationType || '').trim().toLowerCase();
  if (!ALLOWED_OPERATION_TYPES.has(normalizedType)) {
    throw new OfflineSyncForbiddenError();
  }
  const normalizedMethod = String(method || '').trim().toUpperCase();
  if (normalizedMethod === 'DELETE') {
    throw new OfflineSyncForbiddenError();
  }
  const normalizedUrl = String(url || '').toLowerCase();
  if (normalizedUrl && FORBIDDEN_URL_TOKENS.some((tok) => normalizedUrl.includes(tok))) {
    throw new OfflineSyncForbiddenError();
  }
}

const SYNC_DB_NAME = 'providence_pwa_sync_queue_v1';
const SYNC_DB_VERSION = 1;
const SYNC_STORE = 'operations';
const LS_PREFIX = 'prv_syncq_v1:';
const MAX_SYNCED_HISTORY_PER_USER = 25;

let syncDbPromise: Promise<IDBDatabase | null> | null = null;
let engineInitialized = false;
let inFlightSync: Promise<void> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

const queueListeners = new Set<() => void>();

export function generateClientOperationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `op_${Date.now().toString(36)}_${rand}`;
}

function notifyListeners(): void {
  queueListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeSyncQueue(listener: () => void): () => void {
  queueListeners.add(listener);
  return () => {
    queueListeners.delete(listener);
  };
}

function openSyncDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (syncDbPromise) return syncDbPromise;

  syncDbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(SYNC_DB_NAME, SYNC_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SYNC_STORE)) {
          const store = db.createObjectStore(SYNC_STORE, { keyPath: 'clientOperationId' });
          store.createIndex('by_user_id', 'userId', { unique: false });
          store.createIndex('by_scope', 'scope', { unique: false });
          store.createIndex('by_status', 'status', { unique: false });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          syncDbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        syncDbPromise = null;
        resolve(null);
      };
    } catch {
      syncDbPromise = null;
      resolve(null);
    }
  });

  return syncDbPromise;
}

function writeMirrorItem(item: OfflineSyncItem): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${LS_PREFIX}${item.clientOperationId}`, JSON.stringify(item));
  } catch {
    // ignore quota errors
  }
}

function deleteMirrorItem(clientOperationId: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(`${LS_PREFIX}${clientOperationId}`);
  } catch {
    // ignore storage errors
  }
}

function readAllMirrorItems(): OfflineSyncItem[] {
  if (typeof localStorage === 'undefined') return [];
  const results: OfflineSyncItem[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(LS_PREFIX)) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as OfflineSyncItem;
      if (parsed && typeof parsed.clientOperationId === 'string' && typeof parsed.userId === 'string') {
        results.push(parsed);
      }
    }
  } catch {
    // ignore malformed storage entries
  }
  return results;
}

async function idbPutOperation(item: OfflineSyncItem): Promise<void> {
  writeMirrorItem(item);
  const db = await openSyncDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SYNC_STORE, 'readwrite');
      tx.objectStore(SYNC_STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDeleteOperation(clientOperationId: string): Promise<void> {
  deleteMirrorItem(clientOperationId);
  const db = await openSyncDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SYNC_STORE, 'readwrite');
      tx.objectStore(SYNC_STORE).delete(clientOperationId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGetAllOperations(): Promise<OfflineSyncItem[]> {
  const mirrorMap = new Map<string, OfflineSyncItem>();
  readAllMirrorItems().forEach((it) => mirrorMap.set(it.clientOperationId, it));

  const db = await openSyncDb();
  if (!db) {
    return Array.from(mirrorMap.values());
  }

  const fromIdb = await new Promise<OfflineSyncItem[]>((resolve) => {
    try {
      const tx = db.transaction(SYNC_STORE, 'readonly');
      const req = tx.objectStore(SYNC_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });

  fromIdb.forEach((it) => {
    if (it && typeof it.clientOperationId === 'string') {
      mirrorMap.set(it.clientOperationId, it);
    }
  });

  return Array.from(mirrorMap.values());
}

export async function listSyncOperationsForCurrentUser(): Promise<OfflineSyncItem[]> {
  const userId = getCurrentUserId();
  if (!userId) return [];
  const all = await idbGetAllOperations();
  return all
    .filter((item) => item.userId === userId)
    .sort((a, b) => a.savedOfflineAt - b.savedOfflineAt);
}

export async function getUnsyncedOperationsForCurrentUser(): Promise<OfflineSyncItem[]> {
  const list = await listSyncOperationsForCurrentUser();
  return list.filter((item) => item.status !== 'synced');
}

export async function getUnsyncedCountForCurrentUser(): Promise<number> {
  const items = await getUnsyncedOperationsForCurrentUser();
  return items.length;
}

export async function enqueueOfflineOperation(input: {
  clientOperationId?: string;
  operationType: SyncOperationType;
  title: string;
  sectionId: number;
  targetDate?: string;
  homeworkId?: number;
  payload: Record<string, unknown>;
  status?: SyncItemStatus;
  errorMessage?: string | null;
}): Promise<OfflineSyncItem> {
  assertAllowedOfflineSync(input.operationType);

  const scope = getCurrentAuthScope();
  const userId = getCurrentUserId();
  if (!scope || !userId) {
    throw new Error('يجب تسجيل الدخول لحفظ العملية محلياً.');
  }

  const clientOperationId = input.clientOperationId || generateClientOperationId();
  const item: OfflineSyncItem = {
    clientOperationId,
    idempotencyKey: `sync:${clientOperationId}`,
    userId,
    scope,
    operationType: input.operationType,
    title: input.title,
    sectionId: input.sectionId,
    targetDate: input.targetDate,
    homeworkId: input.homeworkId,
    payload: input.payload,
    status: input.status ?? 'pending',
    savedOfflineAt: Date.now(),
    lastAttemptAt: input.status === 'failed' ? Date.now() : null,
    syncedAt: null,
    errorMessage: input.errorMessage ?? null,
    retryCount: input.status === 'failed' ? 1 : 0,
    serverRecordId: null,
  };

  await idbPutOperation(item);
  notifyListeners();
  return item;
}

export async function updateQueuedHomeworkCreate(
  clientOperationId: string,
  updates: { title: string; description: string; subject?: string }
): Promise<OfflineSyncItem | null> {
  const userId = getCurrentUserId();
  if (!userId) return null;

  const all = await idbGetAllOperations();
  const existing = all.find(
    (item) =>
      item.clientOperationId === clientOperationId &&
      item.userId === userId &&
      item.operationType === 'homework_create' &&
      item.status !== 'synced'
  );
  if (!existing) return null;

  const updated: OfflineSyncItem = {
    ...existing,
    title: `واجب: ${updates.title}`,
    savedOfflineAt: Date.now(),
    status: 'pending',
    errorMessage: null,
    payload: {
      ...existing.payload,
      title: updates.title,
      description: updates.description,
      subject: updates.subject ?? existing.payload.subject,
    },
  };

  await idbPutOperation(updated);
  notifyListeners();
  return updated;
}

/**
 * تنظف السجلات التي تمت مزامنتها فقط عند تسجيل الخروج، مع الحفاظ التام على
 * جميع السجلات غير المتزامنة (pending / syncing / failed) دون حذفها أبداً.
 */
export async function cleanupSyncedOperationsOnlyForCurrentUser(): Promise<void> {
  const userId = getCurrentUserId();
  if (!userId) return;

  const all = await idbGetAllOperations();
  const toDelete = all.filter((item) => item.userId === userId && item.status === 'synced');
  await Promise.all(toDelete.map((item) => idbDeleteOperation(item.clientOperationId)));
  notifyListeners();
}

async function trimOldSyncedHistory(userId: string): Promise<void> {
  const all = await idbGetAllOperations();
  const synced = all
    .filter((item) => item.userId === userId && item.status === 'synced')
    .sort((a, b) => (b.syncedAt ?? 0) - (a.syncedAt ?? 0));

  if (synced.length <= MAX_SYNCED_HISTORY_PER_USER) return;
  const excess = synced.slice(MAX_SYNCED_HISTORY_PER_USER);
  await Promise.all(excess.map((item) => idbDeleteOperation(item.clientOperationId)));
}

function clearScheduledRetry(): void {
  if (retryTimer !== null) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function scheduleRetry(maxRetryCount: number): void {
  clearScheduledRetry();
  if (typeof window === 'undefined' || !isBrowserOnline() || !isTabVisible()) return;
  const delayMs = Math.min(60_000, 3_000 * 2 ** Math.min(maxRetryCount, 4));
  retryTimer = window.setTimeout(() => {
    retryTimer = null;
    if (isBrowserOnline() && isTabVisible()) {
      void processSyncQueue();
    }
  }, delayMs);
}

async function dispatchSingleOperation(item: OfflineSyncItem): Promise<{
  syncedAt: number;
  serverRecordId: number | null;
}> {
  assertAllowedOfflineSync(item.operationType);

  const envelope = {
    client_operation_id: item.clientOperationId,
    idempotency_key: item.idempotencyKey,
    saved_offline_at: new Date(item.savedOfflineAt).toISOString(),
    client_sent_at: new Date().toISOString(),
  };

  if (item.operationType === 'attendance') {
    const endpoint = `/mobile/teacher/sections/${item.sectionId}/attendance`;
    assertAllowedOfflineSync(item.operationType, 'POST', endpoint);
    const res = await api.post(endpoint, {
      ...item.payload,
      ...envelope,
    });
    invalidateCacheForMutation('/mobile/teacher');
    const syncedAt = res.data?.synced_at ? Date.parse(String(res.data.synced_at)) : Date.now();
    return {
      syncedAt: Number.isFinite(syncedAt) ? syncedAt : Date.now(),
      serverRecordId: item.sectionId,
    };
  }

  if (item.operationType === 'homework_create') {
    const endpoint = '/mobile/teacher/homework';
    assertAllowedOfflineSync(item.operationType, 'POST', endpoint);
    const res = await api.post(endpoint, {
      ...item.payload,
      ...envelope,
    });
    invalidateCacheForMutation('/mobile/teacher');
    const syncedAt = res.data?.synced_at ? Date.parse(String(res.data.synced_at)) : Date.now();
    return {
      syncedAt: Number.isFinite(syncedAt) ? syncedAt : Date.now(),
      serverRecordId: typeof res.data?.data?.id === 'number' ? res.data.data.id : null,
    };
  }

  // homework_update
  const hwId = Number(item.homeworkId || item.payload.homework_id || item.payload.id || 0);
  const endpoint = `/mobile/teacher/homework/${hwId}`;
  assertAllowedOfflineSync(item.operationType, 'PUT', endpoint);
  const res = await api.put(endpoint, {
    ...item.payload,
    ...envelope,
  });
  invalidateCacheForMutation('/mobile/teacher');
  const syncedAt = res.data?.synced_at ? Date.parse(String(res.data.synced_at)) : Date.now();
  return {
    syncedAt: Number.isFinite(syncedAt) ? syncedAt : Date.now(),
    serverRecordId: typeof res.data?.data?.id === 'number' ? res.data.data.id : hwId,
  };
}

async function runProcessSyncQueue(
  userId: string,
  scope: string,
  options?: { force?: boolean }
): Promise<void> {
  const items = await listSyncOperationsForCurrentUser();
  const queue = items.filter((item) => item.status === 'pending' || item.status === 'failed');
  if (queue.length === 0) return;

  let shouldScheduleRetry = false;
  let highestRetry = 0;

  for (const item of queue) {
    if (!isBrowserOnline() || getCurrentUserId() !== item.userId) {
      break;
    }

    // عدم إعادة فشل تحقق صارم (4xx غير شبكة/تأخر) تلقائياً بلا نهاية إلا عند forced retry أو استعادة اتصال
    if (!options?.force && item.retryCount >= 6) {
      continue;
    }

    const syncingItem: OfflineSyncItem = {
      ...item,
      status: 'syncing',
      lastAttemptAt: Date.now(),
    };
    await idbPutOperation(syncingItem);
    notifyListeners();

    try {
      const { syncedAt, serverRecordId } = await dispatchSingleOperation(syncingItem);
      const syncedItem: OfflineSyncItem = {
        ...syncingItem,
        status: 'synced',
        syncedAt,
        errorMessage: null,
        serverRecordId,
      };
      await idbPutOperation(syncedItem);
      setLastSyncAt(syncedAt, scope);
      notifyLastSyncUpdated(syncedAt, false);
      notifyListeners();

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent(OFFLINE_SYNC_COMPLETED_EVENT, { detail: syncedItem })
        );
      }
    } catch (err: any) {
      const httpStatus = err?.response?.status as number | undefined;

      // انقطاع جلسة المصادقة: إبقاء العملية محفوظة للمستخدم نفسه دون حذفها
      if (httpStatus === 401) {
        const pausedItem: OfflineSyncItem = {
          ...syncingItem,
          status: 'failed',
          lastAttemptAt: Date.now(),
          errorMessage: 'انتهت جلسة الدخول — سجّل دخولك مجدداً بنفس الحساب لإتمام المزامنة.',
        };
        await idbPutOperation(pausedItem);
        notifyListeners();
        break;
      }

      const isTransient =
        isOfflineActionError(err) ||
        isNetworkOfflineError(err) ||
        (typeof httpStatus === 'number' && httpStatus >= 500);

      const nextRetryCount = syncingItem.retryCount + 1;
      const serverMessage = err?.response?.data?.message;
      const failureText = isTransient
        ? (serverMessage || 'تعذر الوصول للخادم مؤقتاً — تم الاحتفاظ بالسجل محلياً وستُعاد المزامنة تلقائياً')
        : (serverMessage || err?.message || 'رفض الخادم العملية');

      const failedItem: OfflineSyncItem = {
        ...syncingItem,
        status: 'failed',
        lastAttemptAt: Date.now(),
        retryCount: nextRetryCount,
        errorMessage: failureText,
      };
      await idbPutOperation(failedItem);
      notifyListeners();

      if (isTransient) {
        shouldScheduleRetry = true;
        highestRetry = Math.max(highestRetry, nextRetryCount);
        break;
      }
    }
  }

  await trimOldSyncedHistory(userId);
  notifyListeners();

  if (shouldScheduleRetry && isBrowserOnline()) {
    scheduleRetry(highestRetry);
  }
}

export function processSyncQueue(options?: { force?: boolean }): Promise<void> {
  if (inFlightSync) {
    return inFlightSync;
  }

  clearScheduledRetry();
  if (!isBrowserOnline()) {
    return Promise.resolve();
  }

  const userId = getCurrentUserId();
  const scope = getCurrentAuthScope();
  if (!userId || !scope) {
    return Promise.resolve();
  }

  // فصل التنفيذ الفعلي عن تعيين القفل حتى لا يبقى Promise مكتمل عالقاً في inFlightSync عند أي خروج مبكر
  const currentRun = runProcessSyncQueue(userId, scope, options).finally(() => {
    if (inFlightSync === currentRun) {
      inFlightSync = null;
    }
  });
  inFlightSync = currentRun;
  return currentRun;
}

export function initOfflineSyncEngine(): void {
  if (engineInitialized || typeof window === 'undefined') return;
  engineInitialized = true;

  subscribeReconnect(() => {
    void processSyncQueue({ force: true });
  });

  document.addEventListener('visibilitychange', () => {
    if (isBrowserOnline() && isTabVisible()) {
      void processSyncQueue();
    } else {
      clearScheduledRetry();
    }
  });

  window.addEventListener('offline', () => {
    clearScheduledRetry();
  });

  if (isBrowserOnline()) {
    window.setTimeout(() => {
      void processSyncQueue();
    }, 300);
  }
}

export function useSyncQueue() {
  const [items, setItems] = useState<OfflineSyncItem[]>([]);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void listSyncOperationsForCurrentUser().then((rows) => {
        if (active) setItems(rows);
      });
    };

    refresh();
    const unsubscribe = subscribeSyncQueue(refresh);
    const onSynced = () => refresh();
    window.addEventListener(OFFLINE_SYNC_COMPLETED_EVENT, onSynced);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener(OFFLINE_SYNC_COMPLETED_EVENT, onSynced);
    };
  }, []);

  const pendingItems = items.filter((i) => i.status === 'pending' || i.status === 'syncing');
  const failedItems = items.filter((i) => i.status === 'failed');
  const syncedItems = items
    .filter((i) => i.status === 'synced')
    .sort((a, b) => (b.syncedAt ?? 0) - (a.syncedAt ?? 0));

  return {
    items,
    pendingItems,
    failedItems,
    syncedItems,
    unsyncedCount: pendingItems.length + failedItems.length,
    isSyncing: items.some((i) => i.status === 'syncing'),
    triggerSync: () => processSyncQueue({ force: true }),
  };
}
