/// <reference types="vite-plugin-pwa/react" />
import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { forceUpdate } from '../lib/forceUpdate';

declare const __APP_BUILD_ID__: string;

export const APP_BUILD_ID = typeof __APP_BUILD_ID__ === 'string' ? __APP_BUILD_ID__ : 'dev';

const PERIODIC_CHECK_MS = 60 * 60 * 1000; // 60 minutes
const FOCUS_THROTTLE_MS = 15 * 60 * 1000; // 15 minutes
const OFFLINE_TOAST_MS = 4000;
const FALLBACK_TIMEOUT_MS = 3000;

export type ManualCheckResult = 'update-available' | 'up-to-date' | 'error';

interface PwaControllerState {
  needRefresh: boolean;
  registration: ServiceWorkerRegistration | null;
  updateServiceWorker: ((reloadPage?: boolean) => Promise<void>) | null;
}

const controller: PwaControllerState = {
  needRefresh: false,
  registration: null,
  updateServiceWorker: null,
};

const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((fn) => fn());
}

export function subscribePwaUpdate(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isPwaUpdateAvailable(): boolean {
  return controller.needRefresh || Boolean(controller.registration?.waiting);
}

/**
 * يستدعي updateServiceWorker(true) المسجّل من vite-plugin-pwa إن توفر.
 */
export async function triggerSwUpdate(): Promise<void> {
  if (controller.updateServiceWorker) {
    await controller.updateServiceWorker(true);
  }
}

/**
 * تطبيق التحديث الفعلي: updateServiceWorker(true) ثم forceUpdate() مع إعادة تحميل مرة واحدة فقط.
 */
export async function applyPwaUpdate(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await triggerSwUpdate();
  } catch {
    // المتابعة نحو forceUpdate
  }
  try {
    await forceUpdate();
  } catch {
    window.location.reload();
  }
}

export async function checkForPwaUpdateManually(): Promise<ManualCheckResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'error';
  }

  if (isPwaUpdateAvailable()) {
    return 'update-available';
  }

  let reg = controller.registration;
  if (!reg && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      reg = (await navigator.serviceWorker.getRegistration('/')) ?? null;
      if (reg) {
        controller.registration = reg;
      }
    } catch {
      return 'error';
    }
  }

  if (!reg) {
    return 'up-to-date';
  }

  try {
    await reg.update();

    if (reg.waiting || controller.needRefresh) {
      controller.needRefresh = true;
      notifyListeners();
      return 'update-available';
    }

    const installing = reg.installing;
    if (installing) {
      const becameWaiting = await new Promise<boolean>((resolve) => {
        const timer = window.setTimeout(() => resolve(Boolean(reg?.waiting)), 5000);
        const onState = () => {
          if (installing.state === 'installed') {
            window.clearTimeout(timer);
            resolve(Boolean(navigator.serviceWorker.controller));
          } else if (installing.state === 'redundant') {
            window.clearTimeout(timer);
            resolve(false);
          }
        };
        installing.addEventListener('statechange', onState);
      });

      if (becameWaiting || reg.waiting || controller.needRefresh) {
        controller.needRefresh = true;
        notifyListeners();
        return 'update-available';
      }
    }

    return 'up-to-date';
  } catch {
    return 'error';
  }
}

export const PwaUpdatePrompt: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);
  const [applying, setApplying] = useState(false);
  const [fallbackVisible, setFallbackVisible] = useState(false);
  const lastFocusCheckRef = useRef<number>(0);
  const fallbackTimerRef = useRef<number | null>(null);

  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      controller.registration = registration;
      notifyListeners();
    },
    onNeedRefresh() {
      controller.needRefresh = true;
      setDismissed(false);
      notifyListeners();
    },
  });

  useEffect(() => {
    controller.needRefresh = needRefresh;
    controller.updateServiceWorker = updateServiceWorker;
    notifyListeners();
  }, [needRefresh, updateServiceWorker]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  // Periodic (60m), visibilitychange, and throttled window focus (15m) update checks
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const runUpdate = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      controller.registration?.update().catch(() => undefined);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runUpdate();
      }
    };

    const onFocus = () => {
      const now = Date.now();
      if (now - lastFocusCheckRef.current < FOCUS_THROTTLE_MS) return;
      lastFocusCheckRef.current = now;
      runUpdate();
    };

    const intervalId = window.setInterval(runUpdate, PERIODIC_CHECK_MS);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Auto-hide offlineReady toast
  useEffect(() => {
    if (!offlineReady) return undefined;
    const timer = window.setTimeout(() => {
      setOfflineReady(false);
    }, OFFLINE_TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [offlineReady, setOfflineReady]);

  const handleConfirmUpdate = async () => {
    if (applying) return;
    setApplying(true);
    setFallbackVisible(false);

    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
    }
    fallbackTimerRef.current = window.setTimeout(() => {
      setApplying(false);
      setFallbackVisible(true);
    }, FALLBACK_TIMEOUT_MS);

    try {
      window.sessionStorage.setItem('pwa_update_reloaded', '1');
    } catch {
      // ignore storage failures
    }

    try {
      await Promise.race([
        updateServiceWorker(true),
        new Promise<void>((resolve) => window.setTimeout(resolve, 600)),
      ]);
    } catch {
      // المتابعة إلى forceUpdate
    }
    try {
      await forceUpdate();
    } catch {
      window.location.reload();
    }
  };

  if (needRefresh && !dismissed) {
    return (
      <div
        role="status"
        aria-live="polite"
        dir="rtl"
        data-testid="pwa-update-banner"
        className="fixed top-2 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[100] w-auto sm:w-full max-w-md bg-slate-900 text-white border border-[#c42e75]/50 rounded-2xl shadow-xl px-3.5 py-2.5 space-y-2 print:hidden"
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <RefreshCw
              className={`w-4 h-4 text-pink-400 shrink-0 ${applying ? 'animate-spin' : ''}`}
            />
            <p className="text-xs font-bold leading-snug">
              يتوفر تحديث جديد للتطبيق
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="pwa-update-now-btn"
              onClick={() => void handleConfirmUpdate()}
              disabled={applying}
              aria-busy={applying}
              className="px-3 py-1.5 rounded-xl bg-[#c42e75] hover:bg-[#a92463] text-white text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-60"
            >
              {applying ? 'جارٍ التحديث...' : 'تحديث الآن'}
            </button>
            <button
              type="button"
              data-testid="pwa-update-later-btn"
              disabled={applying}
              onClick={() => setDismissed(true)}
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              لاحقاً
            </button>
          </div>
        </div>

        {fallbackVisible && (
          <div
            data-testid="pwa-update-fallback-msg"
            className="pt-2 border-t border-white/15 flex items-center justify-between gap-2"
          >
            <p className="text-[11px] text-amber-200 font-semibold leading-snug">
              تعذر التحديث التلقائي. أغلق التطبيق وافتحه مرة واحدة.
            </p>
            <button
              type="button"
              data-testid="pwa-update-manual-reload"
              onClick={() => window.location.reload()}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              إعادة تحميل
            </button>
          </div>
        )}
      </div>
    );
  }

  if (offlineReady) {
    return (
      <div
        role="status"
        aria-live="polite"
        dir="rtl"
        data-testid="pwa-offline-ready-toast"
        className="fixed top-2 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[100] w-auto sm:w-full max-w-md bg-emerald-700 text-white rounded-2xl shadow-lg px-3.5 py-2.5 flex items-center gap-2 print:hidden"
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <p className="text-xs font-bold">التطبيق جاهز للعمل دون اتصال</p>
      </div>
    );
  }

  return null;
};

export default PwaUpdatePrompt;
