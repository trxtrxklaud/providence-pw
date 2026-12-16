import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, History, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  getHolidayBookAuditLogs,
  type HolidayBookAuditEntry,
} from '../api/holidayBookApi';
import { formatLatinNumber } from '../utils/latinDigits';

const ACTION_LABELS: Record<string, string> = {
  hide: 'إخفاء نشاط',
  restore: 'استعادة نشاط',
  restore_all: 'استعادة الكراس للأصل',
  upload_image: 'إضافة صورة',
  upload_pdf: 'إضافة ملف PDF',
  delete_asset: 'حذف مرفق',
  reorder: 'إعادة الترتيب',
};

function formatIsoLatin(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export default function HolidayBookAuditPage() {
  const [logs, setLogs] = useState<HolidayBookAuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHolidayBookAuditLogs({
        action: actionFilter || undefined,
        limit: 100,
      });
      setLogs(data);
    } catch {
      setError('تعذّر تحميل سجل تدقيق كراس العطلة.');
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div dir="rtl" className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5" data-testid="holiday-book-audit-page">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/students"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600" />
              <span>سجل تدقيق تعديلات كراس العطلة</span>
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              متابعة كافة عمليات الإخفاء والاستعادة وإضافة المرفقات وإعادة الترتيب (دون تعديل المصدر الأصلي)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="تصفية حسب الإجراء"
            className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-xs font-bold text-slate-900 dark:text-white"
          >
            <option value="">كل الإجراءات</option>
            {Object.entries(ACTION_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-[44px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-xs font-bold text-slate-500">
          جارٍ تحميل سجل التدقيق...
        </div>
      ) : logs.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center space-y-2">
          <ShieldCheck className="w-8 h-8 mx-auto text-slate-400" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            لا توجد حركات مسجلة بعد.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {logs.map((entry) => (
            <div
              key={entry.id}
              data-testid="audit-log-row"
              className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200 text-[11px] font-black">
                    {ACTION_LABELS[entry.action] || entry.action}
                  </span>
                  {entry.activity_id && (
                    <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200" dir="ltr">
                      {entry.activity_id}
                    </span>
                  )}
                  {entry.student_id && (
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      تلميذ #{formatLatinNumber(entry.student_id)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
                  بواسطة: <span className="font-black">{entry.actor_name || `إداري #${formatLatinNumber(entry.actor_id ?? 0)}`}</span>
                  {entry.ip_address ? (
                    <span className="mx-2 text-[11px] text-slate-500 font-mono" dir="ltr">
                      IP: {entry.ip_address}
                    </span>
                  ) : null}
                </p>
              </div>

              <div className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0" dir="ltr">
                {formatIsoLatin(entry.created_at)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
