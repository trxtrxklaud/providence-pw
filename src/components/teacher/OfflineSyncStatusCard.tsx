import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import { formatSyncTimestamp } from '@/lib/networkState';
import {
  SYNC_STATUS_LABELS,
  useSyncQueue,
} from '@/lib/offlineSyncQueue';
import { useAppStore } from '@/store/useAppStore';

export const OfflineSyncStatusCard: React.FC = () => {
  const isOffline = useAppStore((s) => s.isOffline);
  const { pendingItems, failedItems, syncedItems, unsyncedCount, isSyncing, triggerSync } =
    useSyncQueue();

  const recentSynced = syncedItems.slice(0, 3);
  if (unsyncedCount === 0 && recentSynced.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="offline-sync-status-card"
      className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/90 dark:border-slate-700 shadow-xs space-y-3"
      dir="rtl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {unsyncedCount > 0 ? (
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <CloudOff className="w-4 h-4" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          )}
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white">
              سجل مزامنة الحضور والواجبات
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
              {unsyncedCount > 0
                ? `${SYNC_STATUS_LABELS.pending} (${unsyncedCount})`
                : `${SYNC_STATUS_LABELS.synced} • جميع السجلات محدّثة`}
            </p>
          </div>
        </div>

        {unsyncedCount > 0 && !isOffline && (
          <button
            type="button"
            data-testid="retry-offline-sync-btn"
            disabled={isSyncing}
            onClick={() => void triggerSync()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-amber-300 hover:bg-slate-800 text-[11px] font-black cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'جارٍ المزامنة...' : 'مزامنة الآن'}</span>
          </button>
        )}
      </div>

      {/* Pending items */}
      {pendingItems.map((item) => (
        <div
          key={item.clientOperationId}
          data-testid={`sync-item-${item.status}`}
          className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs"
        >
          <div className="min-w-0">
            <p className="font-extrabold text-slate-900 dark:text-white truncate">{item.title}</p>
            <p className="text-[11px] text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3 shrink-0" />
              <span>
                {item.status === 'syncing'
                  ? SYNC_STATUS_LABELS.syncing
                  : SYNC_STATUS_LABELS.pending}{' '}
                ({formatSyncTimestamp(item.savedOfflineAt)})
              </span>
            </p>
          </div>
        </div>
      ))}

      {/* Failed items */}
      {failedItems.map((item) => (
        <div
          key={item.clientOperationId}
          data-testid="sync-item-failed"
          className="flex items-start justify-between gap-2 p-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-xs"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="font-extrabold text-rose-900 dark:text-rose-200 truncate">{item.title}</p>
            <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{SYNC_STATUS_LABELS.failed}</span>
            </p>
            {item.errorMessage && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                السبب: {item.errorMessage}
              </p>
            )}
          </div>
        </div>
      ))}

      {/* Recently synced items */}
      {recentSynced.map((item) => (
        <div
          key={item.clientOperationId}
          data-testid="sync-item-synced"
          className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-xs"
        >
          <div className="min-w-0">
            <p className="font-extrabold text-emerald-950 dark:text-emerald-100 truncate">
              {item.title}
            </p>
            <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 mt-0.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {SYNC_STATUS_LABELS.synced} • {formatSyncTimestamp(item.syncedAt)}
              </span>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};
