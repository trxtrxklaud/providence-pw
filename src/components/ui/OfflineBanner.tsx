import React, { useState } from 'react';
import { RefreshCw, WifiOff, Clock, CloudUpload } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatSyncTimestamp, isBrowserOnline } from '@/lib/networkState';
import { SYNC_STATUS_LABELS, useSyncQueue } from '@/lib/offlineSyncQueue';

export interface OfflineBannerProps {
  onRetry?: () => void;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ onRetry }) => {
  const isOffline = useAppStore((state) => state.isOffline);
  const lastSyncAt = useAppStore((state) => state.lastSyncAt);
  const servingOfflineCache = useAppStore((state) => state.servingOfflineCache);
  const setOffline = useAppStore((state) => state.setOffline);
  const setServingOfflineCache = useAppStore((state) => state.setServingOfflineCache);
  const { unsyncedCount, failedItems, isSyncing, triggerSync } = useSyncQueue();
  const [checking, setChecking] = useState(false);

  if (!isOffline && !servingOfflineCache && unsyncedCount === 0) return null;

  const handleManualCheck = () => {
    setChecking(true);
    const onlineNow = isBrowserOnline();
    setOffline(!onlineNow);
    if (onlineNow) {
      setServingOfflineCache(false);
      void triggerSync();
    }
    if (onRetry) {
      onRetry();
    } else if (onlineNow) {
      window.dispatchEvent(new Event('online'));
    }
    window.setTimeout(() => setChecking(false), 600);
  };

  return (
    <div
      data-testid="offline-banner"
      role="status"
      aria-live="polite"
      className="bg-amber-500/95 dark:bg-amber-600/95 text-slate-950 px-3 sm:px-4 py-2 text-xs font-bold shadow-sm border-b border-amber-600/30 z-40 print:hidden"
      dir="rtl"
    >
      <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isOffline ? (
            <WifiOff className="w-4 h-4 shrink-0 text-slate-950" />
          ) : (
            <CloudUpload className="w-4 h-4 shrink-0 text-slate-950" />
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-snug">
            <span>
              {isOffline
                ? 'أنت غير متصل بالإنترنت — وضع القراءة الآمن (تُعرض آخر البيانات المحفوظة، والدفعات والحذف متوقفة، ويمكن حفظ الحضور والواجبات محلياً).'
                : unsyncedCount > 0
                  ? failedItems.length > 0 && !isSyncing
                    ? `${SYNC_STATUS_LABELS.failed} (${unsyncedCount})`
                    : `${SYNC_STATUS_LABELS.syncing} (${unsyncedCount})`
                  : 'تم عرض نسخة محفوظة محلياً لحين تحديث الاتصال بالخادم.'}
            </span>
            {unsyncedCount > 0 && isOffline && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-black/15 px-2 py-0.5 rounded-full">
                {SYNC_STATUS_LABELS.pending} ({unsyncedCount})
              </span>
            )}
            {lastSyncAt && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-black/10 px-2 py-0.5 rounded-full">
                <Clock className="w-3 h-3" />
                آخر مزامنة: {formatSyncTimestamp(lastSyncAt)}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleManualCheck}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950 text-amber-300 hover:bg-slate-900 text-[11px] font-extrabold shrink-0 cursor-pointer transition-colors"
        >
          <RefreshCw className={`w-3 h-3 ${checking || isSyncing ? 'animate-spin' : ''}`} />
          <span>{unsyncedCount > 0 && !isOffline ? 'مزامنة الآن' : 'تحديث الاتصال'}</span>
        </button>
      </div>
    </div>
  );
};
