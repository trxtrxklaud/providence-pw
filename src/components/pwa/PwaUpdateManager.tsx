import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

const PUBLIC_PATHS = new Set(['/login', '/login-phone', '/login-gmail', '/register']);
const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;
const FRESH_LAUNCH_WINDOW_MS = 4000;

function canSilentAutoApply(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const active = document.activeElement as HTMLElement | null;
  if (
    active &&
    (active.tagName === 'INPUT' ||
      active.tagName === 'TEXTAREA' ||
      active.tagName === 'SELECT' ||
      active.isContentEditable)
  ) {
    return false;
  }
  if (PUBLIC_PATHS.has(window.location.pathname)) {
    return true;
  }
  return typeof performance !== 'undefined' && performance.now() < FRESH_LAUNCH_WINDOW_MS;
}

/**
 * مدير تحديث Service Worker المعزول:
 * - يسجّل /sw.js مع updateViaCache: 'none' لمنع أي كاش متصفح لملف الـ SW.
 * - مع تفعيل skipWaiting + clientsClaim في الـ SW، يصل التحديث حتى للمستخدمين المثبتين لنسخة 16 نوفمبر القديمة دون إعادة تثبيت.
 * - عند تبدّل الـ controller لنسخة جديدة: يعيد التحميل صامتاً فور الفتح (< 4 ثوانٍ) أو في صفحات الدخول، ويعرض شريط «تحديث الآن» غير الحاجب أثناء الجلسة دون فقدان مدخلات المستخدم.
 * - لا يلمس IndexedDB ولا localStorage ولا أي منطق أعمال.
 */
export const PwaUpdateManager: React.FC = () => {
  const [updateReady, setUpdateReady] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [applying, setApplying] = useState(false);
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return undefined;
    }

    let isMounted = true;
    let registrationRef: ServiceWorkerRegistration | null = null;
    const hadInitialController = Boolean(navigator.serviceWorker.controller);

    const reloadOnce = () => {
      if (reloadingRef.current) return;
      reloadingRef.current = true;
      window.location.reload();
    };

    const handleNewVersionReady = (worker: ServiceWorker | null) => {
      if (!isMounted) return;
      if (canSilentAutoApply()) {
        if (worker) {
          try {
            worker.postMessage({ type: 'SKIP_WAITING' });
          } catch {
            // ignore
          }
        }
        reloadOnce();
        return;
      }
      setWaitingWorker(worker);
      setDismissed(false);
      setUpdateReady(true);
    };

    const onControllerChange = () => {
      // التثبيت الأول على متصفح جديد لا يُعدّ تحديثاً ولا يعيد التحميل
      if (!hadInitialController) return;
      if (canSilentAutoApply()) {
        reloadOnce();
        return;
      }
      if (isMounted) {
        setDismissed(false);
        setUpdateReady(true);
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const checkForUpdates = () => {
      if (!registrationRef || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        return;
      }
      registrationRef.update().catch(() => undefined);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdates();
      }
    };

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        if (!isMounted) return;
        registrationRef = registration;

        if (registration.waiting && navigator.serviceWorker.controller) {
          handleNewVersionReady(registration.waiting);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              handleNewVersionReady(registration.waiting || installing);
            }
          });
        });

        checkForUpdates();
      })
      .catch(() => undefined);

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('online', checkForUpdates);
    const intervalId = window.setInterval(checkForUpdates, UPDATE_CHECK_INTERVAL_MS);

    return () => {
      isMounted = false;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('online', checkForUpdates);
      window.clearInterval(intervalId);
    };
  }, []);

  if (!updateReady || dismissed) {
    return null;
  }

  const handleApplyUpdate = () => {
    setApplying(true);
    if (waitingWorker) {
      try {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      } catch {
        // ignore
      }
    }
    if (!reloadingRef.current) {
      reloadingRef.current = true;
      window.location.reload();
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      dir="rtl"
      className="fixed bottom-20 sm:bottom-5 inset-x-3 sm:inset-x-auto sm:left-5 z-50 max-w-md mx-auto sm:mx-0 bg-slate-900 text-white border border-amber-400/40 rounded-2xl shadow-xl px-4 py-3 flex items-center justify-between gap-3 print:hidden"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <RefreshCw className={`w-4 h-4 text-amber-400 shrink-0 ${applying ? 'animate-spin' : ''}`} />
        <p className="text-xs font-bold leading-snug truncate">
          يتوفر تحديث جديد للتطبيق
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleApplyUpdate}
          disabled={applying}
          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-60"
        >
          {applying ? 'جارٍ التحديث...' : 'تحديث الآن'}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="إغلاق التنبيه"
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
