import { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface ReasonModalProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  confirmTone?: 'purple' | 'amber' | 'rose';
  requireReason?: boolean;
  reasonPlaceholder?: string;
  /** عند التفعيل (وضع تعديل الإدارة): يعرض حقل العدد الجديد من 20 */
  withScoreInput?: boolean;
  initialScore?: number | string;
  conflictMessage?: string | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (payload: { reason: string; score?: number }) => void | Promise<void>;
}

export default function ReasonModal({
  open,
  title,
  description,
  confirmLabel,
  confirmTone = 'purple',
  requireReason = true,
  reasonPlaceholder = 'اكتب سبب هذا الإجراء بوضوح...',
  withScoreInput = false,
  initialScore = '',
  conflictMessage = null,
  loading = false,
  onClose,
  onConfirm,
}: ReasonModalProps) {
  const [reason, setReason] = useState('');
  const [scoreStr, setScoreStr] = useState(String(initialScore ?? ''));
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setScoreStr(String(initialScore ?? ''));
      setLocalError(null);
    }
  }, [open, initialScore]);

  if (!open) return null;

  const toneClasses =
    confirmTone === 'rose'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : confirmTone === 'amber'
        ? 'bg-amber-600 hover:bg-amber-700 text-white'
        : 'bg-purple-700 hover:bg-purple-800 text-white';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    let parsedScore: number | undefined;
    if (withScoreInput) {
      const n = Number(scoreStr);
      if (scoreStr.trim() === '' || Number.isNaN(n) || n < 0 || n > 20) {
        setLocalError('يرجى إدخال علامة صالحة بين 0 و 20.');
        return;
      }
      parsedScore = Math.round(n * 100) / 100;
    }

    if (requireReason && reason.trim().length < 2) {
      setLocalError('ذكر السبب إلزامي لإتمام هذا الإجراء.');
      return;
    }

    void onConfirm({ reason: reason.trim(), score: parsedScore });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      dir="rtl"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md border border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {description && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>
          )}

          {conflictMessage && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{conflictMessage}</span>
            </div>
          )}

          {withScoreInput && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                العلامة الجديدة (من 20)
              </label>
              <input
                type="number"
                step="0.25"
                min="0"
                max="20"
                value={scoreStr}
                onChange={(e) => setScoreStr(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-black text-purple-700 dark:text-purple-300 text-center outline-none focus:border-purple-600"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              السبب الموثق {requireReason ? <span className="text-rose-500">*</span> : null}
            </label>
            <textarea
              rows={3}
              maxLength={255}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={reasonPlaceholder}
              className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-purple-600 resize-none"
              required={requireReason}
            />
          </div>

          {localError && (
            <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {localError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              تراجع
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${toneClasses}`}
            >
              {loading ? 'جاري التنفيذ...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
