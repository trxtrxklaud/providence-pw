import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { parentAPI } from '../../services/parentApi';
import { getActiveEnrollment } from '../../utils/enrollment';
import {
  Users,
  ChevronLeft,
  Calendar,
  BookOpen,
  Award,
  CreditCard,
  Download,
} from 'lucide-react';
import { exportToCSV } from '../../utils/exportUtils';

export default function ChildrenPage() {
  const navigate = useNavigate();
  const [children, setChildren] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    parentAPI
      .getChildren()
      .then((res: any) => {
        if (!cancelled) {
          const list = Array.isArray(res) ? res : res.data || [];
          setChildren(list);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load children:', err);
          setError('تعذر تحميل قائمة الأبناء');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-32 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-44 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
        <div className="h-44 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
      </div>
    );
  }

  if (error || children.length === 0) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs">
        <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">
          {error || 'لا يوجد أبناء مسجلين حالياً'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          إذا كنت مسجلاً ولديك أبناء في المدرسة، يرجى التواصل مع إدارة مركب العناية.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">أبنائي 👨‍👩‍👧</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            متابعة دقيقة لكل مسار دراسي، الجداول، الامتحانات، والتسديد
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const headers = ['الاسم واللقب', 'المعرف', 'المستوى الدراسي', 'القسم', 'السنة الدراسية'];
              const rows = children.map((c) => {
                const activeEnrollment = getActiveEnrollment(c.enrollments) || c.activeEnrollment;
                return [
                  c.name,
                  c.student_code || c.id,
                  activeEnrollment?.level || c.level || 'غير محدد',
                  activeEnrollment?.section || c.section || 'غير محدد',
                  '2026-2027',
                ];
              });
              exportToCSV('قائمة_الأبناء_2026_2027', headers, rows);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تصدير (Excel)</span>
          </button>
          <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-black rounded-full">
            {children.length} {children.length === 1 ? 'ابن' : 'أبناء'}
          </span>
        </div>
      </div>

      {/* Children Cards List */}
      <div className="space-y-4">
        {children.map((child) => {
          const activeEnrollment = getActiveEnrollment(child.enrollments) || child.activeEnrollment;
          const displayLevel = activeEnrollment?.level || child.level || 'السنة الدراسية';
          const displaySection = activeEnrollment?.section || child.section || 'الأساسي';

          return (
            <div
              key={child.id}
              onClick={() => navigate(`/parent/children/${child.id}`)}
              className="group bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800/80 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center font-bold text-lg text-indigo-700 dark:text-indigo-300 shadow-xs">
                    {child.photo_url ? (
                      <img src={child.photo_url} alt={child.name} className="w-full h-full object-cover" />
                    ) : (
                      child.name?.charAt(0) || 'ت'
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {child.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>{displayLevel}</span>
                      <span>•</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        قسم {displaySection}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-50 group-hover:bg-indigo-50 dark:bg-slate-700 dark:group-hover:bg-indigo-950/60 text-slate-400 group-hover:text-indigo-600 transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </div>
              </div>

              {/* Quick Jump Buttons */}
              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/60">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/parent/children/${child.id}?tab=timetable`);
                  }}
                  className="py-1.5 px-2 bg-slate-50 dark:bg-slate-700/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-xl text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  <span>الجدول</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/parent/children/${child.id}?tab=exams`);
                  }}
                  className="py-1.5 px-2 bg-slate-50 dark:bg-slate-700/50 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-xl text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1 transition-colors"
                >
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>الامتحانات</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/parent/children/${child.id}?tab=results`);
                  }}
                  className="py-1.5 px-2 bg-slate-50 dark:bg-slate-700/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                  <span>النتائج</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/parent/children/${child.id}?tab=payments`);
                  }}
                  className="py-1.5 px-2 bg-slate-50 dark:bg-slate-700/50 hover:bg-teal-50 dark:hover:bg-teal-950/40 rounded-xl text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1 transition-colors"
                >
                  <CreditCard className="w-3.5 h-3.5 text-teal-500" />
                  <span>التسديد</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
