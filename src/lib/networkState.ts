import { useEffect, useRef } from 'react';
import { getCurrentAuthScope, getLastSyncAt } from './offlineStorage';

export const OFFLINE_ACTION_BLOCKED_MESSAGE =
  'أنت غير متصل بالإنترنت. لا يمكن تنفيذ هذه العملية أو إرسال البيانات في وضع عدم الاتصال.';

export class OfflineActionBlockedError extends Error {
  readonly isOfflineBlocked = true;
  readonly code = 'OFFLINE_ACTION_BLOCKED';

  constructor(message: string = OFFLINE_ACTION_BLOCKED_MESSAGE) {
    super(message);
    this.name = 'OfflineActionBlockedError';
  }
}

export function isOfflineActionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as Record<string, unknown>;
  return err.isOfflineBlocked === true || err.code === 'OFFLINE_ACTION_BLOCKED';
}

export function isNetworkOfflineError(error: unknown): boolean {
  if (isOfflineActionError(error)) return true;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (!error || typeof error !== 'object') return false;
  const err = error as {
    response?: unknown;
    code?: string;
    message?: string;
    name?: string;
  };
  if (err.response) return false;
  if (err.code === 'ERR_NETWORK' || err.code === 'ECONNABORTED') return true;
  const msg = String(err.message || '').toLowerCase();
  return (
    msg.includes('network error') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('offline')
  );
}

export function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function isTabVisible(): boolean {
  if (typeof document === 'undefined') return true;
  return document.visibilityState !== 'hidden' && !document.hidden;
}

export function canPollInBackground(): boolean {
  return isBrowserOnline() && isTabVisible();
}

export type NetworkStoreBindings = {
  setOffline: (offline: boolean) => void;
  setLastSyncAt: (ts: number | null) => void;
  setServingOfflineCache: (serving: boolean) => void;
};

let networkInitialized = false;
let boundStore: NetworkStoreBindings | null = null;
const reconnectListeners = new Set<() => void>();

export function initNetworkMonitoring(bindings: NetworkStoreBindings): void {
  boundStore = bindings;
  bindings.setOffline(!isBrowserOnline());
  bindings.setLastSyncAt(getLastSyncAt(getCurrentAuthScope()));

  if (networkInitialized || typeof window === 'undefined') return;
  networkInitialized = true;

  window.addEventListener('offline', () => {
    boundStore?.setOffline(true);
  });

  window.addEventListener('online', () => {
    boundStore?.setOffline(false);
    boundStore?.setServingOfflineCache(false);
    reconnectListeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // ignore listener failure
      }
    });
  });
}

export function notifyLastSyncUpdated(ts: number | null, fromOfflineCache = false): void {
  if (ts !== null) {
    boundStore?.setLastSyncAt(ts);
  }
  boundStore?.setServingOfflineCache(fromOfflineCache);
}

export function subscribeReconnect(callback: () => void): () => void {
  reconnectListeners.add(callback);
  return () => {
    reconnectListeners.delete(callback);
  };
}

export function formatSyncTimestamp(ts: number | null | undefined): string {
  if (!ts || !Number.isFinite(ts)) return 'لم تتم المزامنة بعد';
  try {
    return new Date(ts).toLocaleTimeString('ar-TN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'متاح محلياً';
  }
}

/**
 * Polling hook that automatically pauses timers when the browser tab is hidden
 * or when the device is offline, and runs a controlled catch-up refresh on reconnect/resume.
 */
export function useVisibilityPolling(
  callback: () => void,
  intervalMs: number,
  enabled: boolean = true,
  minResumeGapMs: number = 8_000
): void {
  const cbRef = useRef(callback);
  const lastRunRef = useRef<number>(Date.now());

  useEffect(() => {
    cbRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled || intervalMs <= 0 || typeof window === 'undefined') return;

    let timer: ReturnType<typeof setInterval> | null = null;

    const run = () => {
      if (!canPollInBackground()) return;
      lastRunRef.current = Date.now();
      cbRef.current();
    };

    const startTimer = () => {
      if (timer !== null) return;
      if (!canPollInBackground()) return;
      timer = window.setInterval(run, intervalMs);
    };

    const stopTimer = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const handleVisibilityOrNetwork = () => {
      if (canPollInBackground()) {
        startTimer();
        if (Date.now() - lastRunRef.current >= minResumeGapMs) {
          run();
        }
      } else {
        stopTimer();
      }
    };

    startTimer();
    document.addEventListener('visibilitychange', handleVisibilityOrNetwork);
    window.addEventListener('online', handleVisibilityOrNetwork);
    window.addEventListener('offline', stopTimer);

    return () => {
      stopTimer();
      document.removeEventListener('visibilitychange', handleVisibilityOrNetwork);
      window.removeEventListener('online', handleVisibilityOrNetwork);
      window.removeEventListener('offline', stopTimer);
    };
  }, [enabled, intervalMs, minResumeGapMs]);
}
