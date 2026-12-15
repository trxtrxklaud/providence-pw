import React, { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import {
  APP_BUILD_ID,
  applyPwaUpdate,
  isPwaUpdateAvailable,
  subscribePwaUpdate,
} from './PwaUpdatePrompt';

const NOTICE_SEEN_KEY = 'parent_update_notice_seen';
const RELOAD_GUARD_KEY = 'pwa_update_reloaded';

function isAlreadySeen(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(NOTICE_SEEN_KEY) === APP_BUILD_ID;
  } catch {
    return false;
  }
}

function markSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTICE_SEEN_KEY, APP_BUILD_ID);
  } catch {
    // ignore storage failures
  }
}

export const ParentUpdateNotice: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => !isAlreadySeen());
  const [pwaBannerActive, setPwaBannerActive] = useState<boolean>(() => isPwaUpdateAvailable());
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    return subscribePwaUpdate(() => {
      setPwaBannerActive(isPwaUpdateAvailable());
    });
  }, []);

  if (!visible || pwaBannerActive) {
    return null;
  }

  const handleDismiss = () => {
    markSeen();
    setVisible(false);
  };

  const handleUpdateNow = async () => {
    setUpdating(true);
    markSeen();
    try {
      if (isPwaUpdateAvailable()) {
        await applyPwaUpdate();
        return;
      }
      if (typeof window !== 'undefined') {
        try {
          if (window.sessionStorage.getItem(RELOAD_GUARD_KEY) === '1') {
            setVisible(false);
            return;
          }
          window.sessionStorage.setItem(RELOAD_GUARD_KEY, '1');
        } catch {
          // ignore
        }
        window.location.reload();
      }
    } finally {
      setUpdating(false);
    }
  };

  return (
    <section
      role="status"
      aria-live="polite"
      dir="rtl"
      data-testid="parent-update-notice"
      className="mb-4 rounded-2xl border border-[#c42e75]/30 bg-white dark:bg-slate-800 shadow-sm p-3.5 sm:p-4 print:hidden"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-pink-50 dark:bg-pink-950/50 text-[#c42e75] dark:text-pink-300 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
              تم تحديث التطبيق
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              إذا لم تظهر مساحة الطفل، أغلق التطبيق وافتحه مرة واحدة. يمكنك أيضاً السحب للأسفل للتحديث.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="إغلاق الرسالة"
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDismiss}
          disabled={updating}
          data-testid="parent-update-notice-dismiss"
          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          حسناً
        </button>
        <button
          type="button"
          onClick={() => void handleUpdateNow()}
          disabled={updating}
          data-testid="parent-update-notice-refresh"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#c42e75] hover:bg-[#a92463] text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${updating ? 'animate-spin' : ''}`} />
          <span>{updating ? 'جارٍ التحديث...' : 'تحديث الآن'}</span>
        </button>
      </div>
    </section>
  );
};

export default ParentUpdateNotice;
