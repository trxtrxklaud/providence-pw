import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, LogOut, ShieldCheck } from 'lucide-react';
import {
  confirmSafeLogout,
  dismissLogoutWarning,
  subscribeLogoutWarning,
} from '@/lib/logoutGuard';
import {
  SYNC_STATUS_LABELS,
  type OfflineSyncItem,
} from '@/lib/offlineSyncQueue';

export const LogoutWarningModal: React.FC = () => {
  const [items, setItems] = useState<OfflineSyncItem[] | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return subscribeLogoutWarning((req) => {
      setItems(req ? req.items : null);
      setSubmitting(false);
    });
  }, []);

  if (!items || items.length === 0) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await confirmSafeLogout();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="logout-unsynced-warning-modal"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              تنبيه: توجد ({items.length}) سجلات غير متزامنة
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              توجد عمليات حضور أو واجبات محفوظة محلياً لم تُرسل إلى الخادم بعد.
            </p>
          </div>
        </div>

        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-3 space-y-2 max-h-44 overflow-y-auto">
          {items.slice(0, 4).map((item) => (
            <div key={item.clientOperationId} className="text-xs flex items-center justify-between gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                {item.title}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 text-[10px] font-extrabold shrink-0">
                <Clock className="w-3 h-3" />
                {item.status === 'failed' ? 'بانتظار إعادة الإرسال' : SYNC_STATUS_LABELS.pending}
              </span>
            </div>
          ))}
          {items.length > 4 && (
            <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
              + {items.length - 4} سجلات أخرى في قائمة الانتظار
            </p>
          )}
        </div>

        <div className="flex items-start gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-3">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>
            لن تُحذف هذه السجلات عند تسجيل الخروج؛ ستبقى محفوظة بأمان على هذا الجهاز لتُزامَن تلقائياً عند عودة الاتصال ودخولك بنفس الحساب.
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={dismissLogoutWarning}
            className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black cursor-pointer"
          >
            البقاء وإبقاء الجلسة
          </button>
          <button
            type="button"
            data-testid="confirm-logout-with-unsynced"
            disabled={submitting}
            onClick={() => void handleConfirm()}
            className="flex-1 px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{submitting ? 'جارٍ الخروج...' : 'خروج مع حفظ السجلات'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
