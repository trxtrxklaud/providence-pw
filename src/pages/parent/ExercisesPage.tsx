import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { parentAPI, type ExerciseItem } from '../../services/parentApi';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  Download,
  ChevronRight,
  FileText,
} from 'lucide-react';

export default function ExercisesPage() {
  const navigate = useNavigate();
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    parentAPI
      .getAllExercises()
      .then((res) => {
        setExercises(res.exercises || []);
        setError(null);
      })
      .catch((err) => {
        console.error('Failed to load exercises:', err);
        // فشل الAPI = خطأ يُعرض، وليس قائمة فارغة
        if (!silent) {
          setError('تعذر تحميل التمارين من الخادم. يرجى التحقق من اتصالك وإعادة المحاولة.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const subjects = ['all', ...Array.from(new Set(exercises.map((e) => e.subject)))];

  const filtered = selectedSubject === 'all'
    ? exercises
    : exercises.filter((e) => e.subject === selectedSubject);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-44 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-28 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
        <div className="h-28 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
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
            <h2 className="text-lg font-black text-slate-900 dark:text-white">التمارين والموارد 📖</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              سلاسل التمارين والموارد التعليمية الإضافية
            </p>
          </div>
        </div>
      </div>

      {/* خطأ جلب الخادم — قبل أي عرض للقوائم الفارغة */}
      {error && exercises.length === 0 ? (
        <ErrorState
          title="تعذر تحميل التمارين"
          message={error}
          onRetry={() => loadData()}
        />
      ) : (
      <>

      {/* Subject Filter */}
      {subjects.length > 2 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {subjects.map((s) => (
            <button
              key={s}
              onClick={() => setSelectedSubject(s)}
              className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedSubject === s
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700'
              }`}
            >
              {s === 'all' ? `جميع المواد (${exercises.length})` : s}
            </button>
          ))}
        </div>
      )}

      {/* Exercises Cards */}
      {filtered.length > 0 ? (
        <div className="space-y-3.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold">
                    {item.subject}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {item.created_at}
                  </span>
                </div>

                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">
                  {item.title}
                </h4>
                {item.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-end">
                {item.file_url ? (
                  <a
                    href={item.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تحميل التمرين (PDF)</span>
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">تمرين مدرسي معتمد</span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-slate-400 text-xs shadow-xs">
          <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">
            لا توجد تمارين منشورة حالياً
          </h4>
          <p className="max-w-xs mx-auto">
            سيقوم الأساتذة بنشر ملفات الدعم وسلاسل التمارين بشكل دوري.
          </p>
        </div>
      )}
      </>
      )}
    </div>
  );
}
