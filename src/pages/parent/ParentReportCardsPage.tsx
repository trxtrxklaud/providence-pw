import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  ChevronRight,
  GraduationCap,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { reportCardsApi, type StudentReportCardItem } from '../../services/reportCardsApi';
import { parentAPI } from '../../services/parentApi';
import { ErrorState } from '../../components/ui/ErrorState';

function getGradeBadgeStyle(label: string, average: number | null): string {
  const norm = label.trim();
  if (norm.includes('ممتاز') || (average !== null && average >= 16)) {
    return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
  }
  if (norm.includes('حسن جداً') || norm.includes('جيد جداً') || (average !== null && average >= 14)) {
    return 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800';
  }
  if (norm.includes('حسن') || norm.includes('جيد') || (average !== null && average >= 12)) {
    return 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800';
  }
  if (norm.includes('متوسط') && !norm.includes('دون')) {
    return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
  }
  if (average !== null && average >= 10) {
    return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
  }
  return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
}

export default function ParentReportCardsPage() {
  const navigate = useNavigate();
  const [cards, setCards] = useState<StudentReportCardItem[]>([]);
  const [terms, setTerms] = useState<string[]>([]);
  const [children, setChildren] = useState<Array<{ id: number; name: string }>>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | 'all'>('all');
  const [selectedTerm, setSelectedTerm] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.allSettled([reportCardsApi.listParentCards(), parentAPI.getChildren()])
      .then(([cardsRes, childrenRes]) => {
        if (cardsRes.status === 'fulfilled') {
          setCards(cardsRes.value.data);
          setTerms(cardsRes.value.terms);
        } else {
          setError('تعذر تحميل بطاقات نتائج التلاميذ. يرجى المحاولة مجدداً.');
        }
        if (childrenRes.status === 'fulfilled') {
          const list = Array.isArray(childrenRes.value)
            ? childrenRes.value
            : (childrenRes.value as any)?.data || [];
          setChildren(list.map((c: any) => ({ id: c.id, name: c.name })));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return cards.filter((c) => {
      if (selectedChildId !== 'all' && c.student_id !== selectedChildId) return false;
      if (selectedTerm !== 'all' && c.term !== selectedTerm) return false;
      return true;
    });
  }, [cards, selectedChildId, selectedTerm]);

  if (loading && cards.length === 0) {
    return (
      <div className="space-y-4 animate-pulse" dir="rtl">
        <div className="h-8 w-44 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
      </div>
    );
  }

  if (error && cards.length === 0) {
    return <ErrorState title="تعذر تحميل نتائج التلاميذ" message={error} onRetry={loadData} />;
  }

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer shadow-xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <GraduationCap className="w-5 h-5 text-[#c42e75]" />
              <span>نتائج التلاميذ</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              بطاقات الأعداد والمعدلات الفصلية وسجل النتائج السابقة
            </p>
          </div>
        </div>
      </div>

      {/* Children Filter */}
      {children.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedChildId('all')}
            className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
              selectedChildId === 'all'
                ? 'bg-[#c42e75] text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-slate-700'
            }`}
          >
            كل الأبناء ({cards.length})
          </button>
          {children.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedChildId(c.id)}
              className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                selectedChildId === c.id
                  ? 'bg-[#c42e75] text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-slate-700'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Term Archive Filter */}
      {terms.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedTerm('all')}
            className={`py-1.5 px-3 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer ${
              selectedTerm === 'all'
                ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            كل الفصول (الأرشيف)
          </button>
          {terms.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTerm(t)}
              className={`py-1.5 px-3 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                selectedTerm === t
                  ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {/* Report Cards List */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs space-y-2">
          <Award className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">
            لا توجد نتائج منشورة حالياً
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            ستظهر بطاقة نتيجة ابنك هنا فور تصديرها من إدارة المدرسة مع إشعار فوري.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((card) => {
            const avg = card.parsed_data.average;
            const gradeLabel = card.parsed_data.grade_label || 'معتمد';
            const subjects = card.parsed_data.subjects || [];
            const remarks = card.parsed_data.remarks;
            const badgeCls = getGradeBadgeStyle(gradeLabel, avg);

            return (
              <article
                key={card.id}
                className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/80 shadow-sm overflow-hidden"
              >
                {/* Card Top Banner */}
                <div className="bg-linear-to-l from-[#181824] to-[#26263a] text-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-amber-300 text-[11px] font-bold mb-1.5">
                        <Sparkles className="w-3 h-3" />
                        <span>{card.term}</span>
                      </span>
                      <h3 className="text-base font-black text-white">{card.student_name}</h3>
                      {card.section_label && (
                        <p className="text-xs text-white/70 mt-0.5">{card.section_label}</p>
                      )}
                    </div>

                    {/* Large Prominent Average + Colored Grade Badge */}
                    <div className="text-left flex flex-col items-end shrink-0">
                      <span className="text-[10px] font-bold text-white/70">المعدل العام</span>
                      <div className="text-3xl font-black tracking-tight font-mono text-white leading-none my-1">
                        {avg !== null ? avg.toFixed(2) : '—'}
                        <span className="text-xs font-bold text-white/60 mr-1">/20</span>
                      </div>
                      <span
                        className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-black border ${badgeCls}`}
                      >
                        {gradeLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Subjects Table */}
                <div className="p-4 sm:p-5 space-y-4">
                  {subjects.length > 0 && (
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#c42e75]" />
                        <span>المواد والنقاط</span>
                      </h4>
                      <div className="rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400">
                            <tr>
                              <th className="py-2.5 px-3 text-right font-bold">المادة</th>
                              <th className="py-2.5 px-3 text-left font-bold">النقطة</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                            {subjects.map((sub, idx) => (
                              <tr key={`${card.id}-sub-${idx}`}>
                                <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-slate-100">
                                  {sub.name}
                                </td>
                                <td className="py-2.5 px-3 text-left font-mono font-black text-slate-900 dark:text-white">
                                  {sub.score}
                                  <span className="text-[10px] font-normal text-slate-400 mr-0.5">
                                    /{sub.max_score || 20}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Remarks */}
                  {remarks && (
                    <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 flex items-start gap-2.5">
                      <MessageSquareText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300 block mb-0.5">
                          الملاحظات
                        </span>
                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                          {remarks}
                        </p>
                      </div>
                    </div>
                  )}

                  {card.published_at && (
                    <div className="text-[10px] text-slate-400 font-mono text-left">
                      تاريخ النشر: {card.published_at.slice(0, 10)}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
