import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { parentAPI, type ResultItem } from '../../services/parentApi';
import { useVisibilityPolling } from '@/lib/networkState';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  Award,
  ChevronRight,
} from 'lucide-react';

export default function ResultsPage() {
  const navigate = useNavigate();
  const [results, setResults] = useState<ResultItem[]>([]);
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResults = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    Promise.allSettled([
      parentAPI.getAllResults(),
      parentAPI.getChildren(),
    ])
      .then(([resRes, chRes]) => {
        if (resRes.status === 'fulfilled') {
          setResults(resRes.value.results || []);
          setError(null);
        } else {
          console.error('Failed to load results:', resRes.reason);
          if (!silent) {
            setError('تعذر تحميل النتائج والأعداد. يرجى التحقق من اتصالك بالإنترنت.');
          }
        }
        if (chRes.status === 'fulfilled') {
          const list = Array.isArray(chRes.value) ? chRes.value : (chRes.value as any).data || [];
          setChildren(list);
        }
      })
      .catch((err) => {
        console.error('Failed in fetchResults:', err);
        if (!silent) {
          setError('حدث خطأ أثناء تحميل البيانات.');
        }
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchResults(false);
  }, [fetchResults]);

  useVisibilityPolling(() => {
    fetchResults(true);
  }, 20_000);

  const filtered = selectedChildId === 'all'
    ? results
    : results.filter((r) => r.student_id === selectedChildId);

  if (loading && results.length === 0 && !error) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-44 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-28 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
        <div className="h-28 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
      </div>
    );
  }

  if (error && results.length === 0) {
    return (
      <div className="space-y-5" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer shadow-xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">النتائج والتقييمات 📊</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                متابعة الأعداد والملاحظات التقييمية لكل مادة
              </p>
            </div>
          </div>
        </div>
        <ErrorState
          title="تعذر تحميل النتائج"
          message={error}
          onRetry={() => {
            setError(null);
            fetchResults(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer shadow-xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">النتائج والتقييمات 📊</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              متابعة الأعداد والملاحظات التقييمية لكل مادة
            </p>
          </div>
        </div>
      </div>

      {/* Children Filter */}
      {children.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedChildId('all')}
            className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedChildId === 'all'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700'
            }`}
          >
            جميع الأبناء ({results.length})
          </button>
          {children.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedChildId(c.id)}
              className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedChildId === c.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Results List */}
      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((item) => {
            const score = item.score;
            const max = item.max_score;
            const isExcellent = score >= 16;
            const isGood = score >= 12 && score < 16;
            const isPassing = score >= 10 && score < 12;

            const badgeColor = isExcellent
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              : isGood
              ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
              : isPassing
              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex items-center justify-between"
              >
                <div>
                  <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 block mb-0.5">
                    {item.student_name ? `${item.student_name} (${item.section || ''})` : item.term}
                  </span>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">
                    {item.subject}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    الفترة: {item.term || 'الفصل الأول'}
                  </p>
                  {item.remarks && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 bg-slate-50 dark:bg-slate-700/50 p-2 rounded-xl italic">
                      ملاحظة الأستاذ: « {item.remarks} »
                    </p>
                  )}
                </div>

                <div className="text-left flex flex-col items-end">
                  <span className={`px-4 py-2 rounded-2xl text-base font-black font-mono shadow-xs ${badgeColor}`}>
                    {score} <span className="text-xs font-normal opacity-70">/ {max}</span>
                  </span>
                  {item.published_at && (
                    <span className="text-[10px] text-slate-400 mt-1.5 font-mono">
                      تاريخ النشر: {item.published_at}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-slate-400 text-xs shadow-xs">
          <Award className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">
            لا توجد أعداد منشورة حالياً
          </h4>
          <p className="max-w-xs mx-auto">
            ستظهر الأعداد والتقييمات الفصلية فور اعتمادها ونشرها من قبل إدارة المدرسة والمعلمين.
          </p>
        </div>
      )}
    </div>
  );
}
