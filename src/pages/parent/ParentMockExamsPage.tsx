import { useState, useEffect, useCallback } from 'react';
import {
  Award,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  BookOpen,
  Info,
} from 'lucide-react';
import { mockExamService } from '@/services/mockExamService';
import { useAuthStore } from '@/store/useAuthStore';

interface ParentSubjectResult {
  subject_id: number;
  subject_code: string;
  subject_name: string;
  max_score: number;
  is_non_20_scale?: boolean;
  coefficient: number;
  attendance_status: 'pending' | 'present' | 'absent_excused' | 'absent_unexcused';
  attendance_label: string;
  raw_score: number | null;
  normalized_score_20: number | null;
  previous_cycle_name?: string | null;
  previous_raw_score?: number | null;
  previous_max_score?: number | null;
  previous_score_20?: number | null;
  diff_vs_prev_points?: number | null;
  trend_key?: string | null;
  trend_label?: string | null;
  remarks: string | null;
}

interface CommonSubjectComparison {
  subject_code: string;
  subject_name: string;
  previous_score_20: number;
  current_score_20: number;
  diff_points: number;
  trend_key: string;
  trend_label: string;
}

interface PreviousCycleComparison {
  previous_cycle_id: number;
  previous_cycle_name: string;
  fair_comparison_available: boolean;
  overall_comparable: boolean;
  comparison_scope: 'full_cycle' | 'common_subjects_only' | 'unavailable';
  scope_label: string;
  unavailable_reason?: string;
  previous_average_20: number | null;
  current_average_20: number | null;
  diff_points: number | null;
  trend_key: string;
  trend_label: string;
  common_subjects_count: number;
  common_weighted_previous_20?: number | null;
  common_weighted_current_20?: number | null;
  common_weighted_diff_points?: number | null;
  common_subjects: CommonSubjectComparison[];
}

interface ParentCycleResult {
  cycle_id: number;
  cycle_number: number;
  cycle_name: string;
  results_published_at: string | null;
  is_complete: boolean;
  is_partial: boolean;
  completion_label: string;
  incomplete_reason?: string | null;
  average_20: number | null;
  category_band: string;
  category_label: string;
  present_subjects_count: number;
  total_subjects_count: number;
  absent_excused_count: number;
  absent_unexcused_count: number;
  pending_subjects_count: number;
  reference_snapshot?: {
    period_key: string | null;
    period_label: string | null;
    reference_average_20: number;
  } | null;
  reference_comparison: {
    period_key: string | null;
    period_label: string | null;
    reference_average_20: number;
    diff_points: number | null;
    trend_key?: string;
    trend_label?: string;
  } | null;
  previous_cycle_comparison?: PreviousCycleComparison | null;
  section_average_20: number | null;
  subjects: ParentSubjectResult[];
}

interface EvolutionPoint {
  cycle_id: number;
  cycle_number: number;
  cycle_name: string;
  is_complete: boolean;
  is_partial: boolean;
  average_20: number | null;
  gap_reason: string | null;
  reference_period_key: string | null;
  reference_period_label: string | null;
  reference_average_20: number | null;
  section_average_20: number | null;
}

interface ParentChildMockExamPayload {
  student: {
    id: number;
    name: string;
    level?: string;
    section?: string;
  };
  evolution_chart?: {
    points: EvolutionPoint[];
    reference_varies_across_cycles: boolean;
    shared_reference_line: {
      period_key: string | null;
      period_label: string | null;
      reference_average_20: number;
    } | null;
  };
  published_cycles: ParentCycleResult[];
}

function renderTrendBadge(trendKey?: string | null, trendLabel?: string | null, diffPoints?: number | null) {
  if (!trendLabel) return null;

  const formattedDiff =
    diffPoints !== null && diffPoints !== undefined
      ? ` (${diffPoints > 0 ? '+' : ''}${diffPoints.toFixed(2)} نقطة)`
      : '';

  if (trendKey === 'improved') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-extrabold">
        <TrendingUp className="w-3 h-3 shrink-0" />
        <span>
          {trendLabel}
          {formattedDiff}
        </span>
      </span>
    );
  }

  if (trendKey === 'declined') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-extrabold">
        <TrendingDown className="w-3 h-3 shrink-0" />
        <span>
          {trendLabel}
          {formattedDiff}
        </span>
      </span>
    );
  }

  if (trendKey === 'stable') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-[11px] font-extrabold">
        <Minus className="w-3 h-3 shrink-0" />
        <span>
          {trendLabel}
          {formattedDiff}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 text-[11px] font-bold">
      <Info className="w-3 h-3 shrink-0" />
      <span>{trendLabel}</span>
    </span>
  );
}

/**
 * مخطط خطي SVG خفيف لتطور المعدل عبر الدورات المنشورة:
 * - لا يصل الخط عبر دورة غير مكتملة (يكسر المسار ويعرض علامة فجوة مع سبب عدم الاكتمال).
 * - يرسم خطاً مرجعياً أفقياً واحداً فقط إذا اشتركت كل الدورات في نفس الفترة والقيمة المرجعية.
 * - إذا اختلفت الفترات أو القيم المرجعية بين الدورات، يعرض مرجع كل دورة بوضوح دون رسم خط أفقي واحد مضلل.
 */
function ParentEvolutionLineChart({
  studentName,
  chart,
}: {
  studentName: string;
  chart: NonNullable<ParentChildMockExamPayload['evolution_chart']>;
}) {
  const points = chart.points || [];
  if (points.length === 0) return null;

  const width = 320;
  const height = 165;
  const padLeft = 30;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx: number) => {
    if (points.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (points.length - 1)) * plotW;
  };

  const getY = (score20: number) => {
    const clamped = Math.max(0, Math.min(20, score20));
    return padTop + plotH - (clamped / 20) * plotH;
  };

  // تقسيم الخط إلى مقاطع متصلة فقط بين الدورات المكتملة المتتالية (لا نصل الخط عبر دورة جزئية أبداً)
  const segments: Array<Array<{ x: number; y: number }>> = [];
  let currentSegment: Array<{ x: number; y: number }> = [];

  points.forEach((pt, idx) => {
    if (pt.is_complete && pt.average_20 !== null) {
      currentSegment.push({ x: getX(idx), y: getY(pt.average_20) });
    } else {
      if (currentSegment.length > 0) {
        segments.push(currentSegment);
        currentSegment = [];
      }
    }
  });
  if (currentSegment.length > 0) {
    segments.push(currentSegment);
  }

  const sharedRef = chart.shared_reference_line;

  return (
    <div
      data-testid="parent-evolution-svg-card"
      className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
            مسار تطور المعدل عبر الدورات المنشورة (على سلم /20)
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            تُوصل النقاط للمعدلات المكتملة فقط؛ وتظهر الدورات الجزئية كفجوة منفصلة دون وصل مضلل
          </p>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`مخطط تطور معدل التلميذ ${studentName} عبر الدورات التجريبية المنشورة`}
        >
          <title>تطور معدل {studentName} عبر الدورات التجريبية المنشورة</title>
          <desc>
            مخطط خطي يعرض معدل التلميذ من 20 في كل دورة مكتملة، مع فصل الدورات الجزئية غير المكتملة وعدم وصل الخط عبرها.
          </desc>

          {/* خطوط الشبكة الأفقية (0، 10، 15، 20) */}
          {[0, 10, 15, 20].map((val) => {
            const y = getY(val);
            return (
              <g key={val}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={val === 10 ? '#94a3b8' : '#e2e8f0'}
                  strokeWidth={val === 10 ? 1 : 0.75}
                  strokeDasharray={val === 10 ? '3,3' : undefined}
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="#64748b"
                  fontWeight="bold"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* خط مرجعي أفقي واحد فقط عندما تتطابق الفترة والقيمة المرجعية عبر كل الدورات */}
          {sharedRef && !chart.reference_varies_across_cycles && (
            <g data-testid="shared-reference-horizontal-line">
              <line
                x1={padLeft}
                y1={getY(sharedRef.reference_average_20)}
                x2={width - padRight}
                y2={getY(sharedRef.reference_average_20)}
                stroke="#d97706"
                strokeWidth="1.5"
                strokeDasharray="5,4"
              />
              <text
                x={width - padRight - 2}
                y={Math.max(12, getY(sharedRef.reference_average_20) - 4)}
                textAnchor="end"
                fontSize="8.5"
                fill="#b45309"
                fontWeight="bold"
              >
                المرجع ({sharedRef.period_label || 'الدراسي'}): {sharedRef.reference_average_20.toFixed(2)}
              </text>
            </g>
          )}

          {/* المقاطع المتصلة بين الدورات المكتملة فقط */}
          {segments.map((seg, sIdx) => {
            if (seg.length < 2) return null;
            const polyPoints = seg.map((p) => `${p.x},${p.y}`).join(' ');
            return (
              <polyline
                key={sIdx}
                fill="none"
                stroke="#4f46e5"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polyPoints}
              />
            );
          })}

          {/* نقاط الدورات المكتملة أو علامات الفجوة للدورات الجزئية */}
          {points.map((pt, idx) => {
            const x = getX(idx);
            const shortLabel = `د${pt.cycle_number}`;

            if (pt.is_complete && pt.average_20 !== null) {
              const y = getY(pt.average_20);
              return (
                <g key={pt.cycle_id}>
                  {/* عند اختلاف المراجع بين الدورات نعرض نقطة المرجع الخاصة بكل دورة منفردة دون خط أفقي واحد */}
                  {chart.reference_varies_across_cycles && pt.reference_average_20 !== null && (
                    <rect
                      x={x - 3.5}
                      y={getY(pt.reference_average_20) - 3.5}
                      width="7"
                      height="7"
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth="1"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r="4.5"
                    fill="#4f46e5"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y={Math.max(11, y - 7)}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#1e1b4b"
                    fontWeight="bold"
                  >
                    {pt.average_20.toFixed(2)}
                  </text>
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#334155"
                    fontWeight="bold"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            }

            // دورة جزئية غير مكتملة: فجوة صريحة وخط عمودي متقطع بدون وصل الخط
            const midY = padTop + plotH / 2;
            return (
              <g key={pt.cycle_id} data-testid={`chart-partial-gap-${pt.cycle_id}`}>
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={padTop + plotH}
                  stroke="#f59e0b"
                  strokeWidth="1.2"
                  strokeDasharray="2,3"
                />
                <polygon
                  points={`${x},${midY - 5} ${x + 5},${midY} ${x},${midY + 5} ${x - 5},${midY}`}
                  fill="#fef3c7"
                  stroke="#d97706"
                  strokeWidth="1.5"
                />
                <text
                  x={x}
                  y={midY - 8}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="#b45309"
                  fontWeight="bold"
                >
                  جزئية
                </text>
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#b45309"
                  fontWeight="bold"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* توضيح المرجع لكل دورة عند اختلاف الفترات أو القيم المرجعية */}
      {chart.reference_varies_across_cycles && (
        <div
          data-testid="varying-reference-notice"
          className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 space-y-1.5"
        >
          <p className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200">
            مرجع كل دورة (اختلفت الفترة أو القيمة المرجعية بين الدورات لذا لا يُرسم خط أفقي واحد):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {points.map((pt) => (
              <div
                key={pt.cycle_id}
                className="text-[11px] text-amber-900 dark:text-amber-200 bg-white/80 dark:bg-slate-900/60 rounded-xl px-2.5 py-1.5 border border-amber-200/70"
              >
                <span className="font-extrabold">{pt.cycle_name}: </span>
                {pt.reference_average_20 !== null ? (
                  <span>
                    {pt.reference_period_label || 'المعدل المرجعي'} ={' '}
                    <strong className="font-black">{pt.reference_average_20.toFixed(2)} / 20</strong>
                  </span>
                ) : (
                  <span className="text-slate-500">لا يوجد معدل مرجعي مرصود</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* توضيح أسباب الفجوات للدورات الجزئية إن وجدت */}
      {points.some((p) => p.is_partial) && (
        <div className="space-y-1">
          {points
            .filter((p) => p.is_partial)
            .map((p) => (
              <p
                key={p.cycle_id}
                className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 rounded-xl px-3 py-1.5 border border-amber-200"
              >
                • {p.cycle_name}: {p.gap_reason || 'نتيجة جزئية غير مكتملة — لم يُوصل الخط البياني عبرها.'}
              </p>
            ))}
        </div>
      )}
    </div>
  );
}

export default function ParentMockExamsPage() {
  const currentUserId = useAuthStore((s) => s.user?.id);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [childrenData, setChildrenData] = useState<ParentChildMockExamPayload[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setChildrenData([]);
    setSelectedStudentId(null);
    try {
      const res = await mockExamService.getParentAllMockExams();
      const list: ParentChildMockExamPayload[] = res.children || [];
      setChildrenData(list);
      if (list.length > 0) {
        setSelectedStudentId((prev) =>
          prev && list.some((c) => c.student.id === prev) ? prev : list[0].student.id
        );
      }
    } catch (err: any) {
      setChildrenData([]);
      setSelectedStudentId(null);
      setError(err?.response?.data?.message || 'تعذّر تحميل نتائج الامتحانات التجريبية.');
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!isAuthenticated || !currentUserId) {
      setChildrenData([]);
      setSelectedStudentId(null);
      return;
    }
    void loadData();
    return () => {
      setChildrenData([]);
      setSelectedStudentId(null);
    };
  }, [loadData, isAuthenticated, currentUserId]);

  const activeChild =
    childrenData.find((c) => c.student.id === selectedStudentId) || childrenData[0] || null;

  return (
    <div className="space-y-4 overflow-x-hidden" dir="rtl">
      {/* Header */}
      <div className="rounded-3xl bg-[#0e0e16] text-white p-5 border border-amber-500/20 shadow-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold">الامتحانات التجريبية ونتائجها</h1>
              <p className="text-xs text-slate-300 mt-0.5">
                كشف الأعداد المعتمدة والمقارنات ومسار التطور للدورات التجريبية المنشورة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-amber-400 cursor-pointer"
            title="تحديث"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 p-3.5 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center text-xs font-bold text-slate-500">
          جارٍ تحميل نتائج التجريبيات المعتمدة...
        </div>
      ) : error ? null : childrenData.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-700 space-y-2">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-extrabold text-slate-800 dark:text-white">
            لا توجد بيانات تلاميذ مسجلين في المستويات المعنية بالتجريبيات حالياً
          </p>
        </div>
      ) : (
        <>
          {/* Child Selector (if multiple children) */}
          {childrenData.length > 1 && (
            <div className="grid grid-cols-2 gap-2">
              {childrenData.map((item) => {
                const isSelected = item.student.id === activeChild?.student.id;
                return (
                  <button
                    key={item.student.id}
                    type="button"
                    onClick={() => setSelectedStudentId(item.student.id)}
                    className={`p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#0e0e16] text-amber-400 border-amber-500/40 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-extrabold truncate">{item.student.name}</p>
                    <p className="text-[11px] opacity-75 mt-0.5">
                      {item.student.level || ''} {item.student.section ? `• القسم ${item.student.section}` : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {activeChild && (
            <div className="space-y-4">
              {/* Student Info Banner */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {activeChild.student.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeChild.student.level || ''}{' '}
                    {activeChild.student.section ? `— القسم ${activeChild.student.section}` : ''}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                  {activeChild.published_cycles.length} دورات منشورة
                </span>
              </div>

              {activeChild.published_cycles.length === 0 ? (
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-700 space-y-2">
                  <Award className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">
                    لم يتم نشر نتائج أي دورة تجريبية بعد
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ستظهر الأعداد والمعدلات هنا فور اعتمادها ونشرها رسمياً من قِبل الإدارة.
                  </p>
                </div>
              ) : (
                <>
                  {/* مخطط تطور المعدل عبر الدورات المنشورة */}
                  {activeChild.evolution_chart && activeChild.evolution_chart.points.length > 0 && (
                    <ParentEvolutionLineChart
                      studentName={activeChild.student.name}
                      chart={activeChild.evolution_chart}
                    />
                  )}

                  {activeChild.published_cycles.map((cycle) => {
                    const isPartial = cycle.is_partial;
                    const prevComp = cycle.previous_cycle_comparison;

                    return (
                      <div
                        key={cycle.cycle_id}
                        data-testid={`parent-cycle-card-${cycle.cycle_id}`}
                        className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4"
                      >
                        {/* Cycle Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-3">
                          <div>
                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {cycle.cycle_name}
                            </h3>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              معتمدة ومنشورة رسمياً
                            </p>
                          </div>

                          <span
                            className={`px-3 py-1 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 ${
                              isPartial
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200'
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                            }`}
                          >
                            {isPartial ? (
                              <AlertCircle className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            {cycle.completion_label}
                          </span>
                        </div>

                        {/* Summary Metrics */}
                        {isPartial ? (
                          <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3.5 space-y-1.5">
                            <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                              نتيجة جزئية (غير مكتملة) — لا يُحتسب معدل نهائي للدورة
                            </p>
                            <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                              {cycle.incomplete_reason ||
                                `حضر التلميذ في ${cycle.present_subjects_count} من أصل ${cycle.total_subjects_count} مواد. تُعرض أعداد المواد الحاضرة دون تصنيف نجاح/رسوب للدورة.`}
                            </p>
                            {cycle.reference_snapshot && (
                              <p className="text-[11px] font-bold text-amber-900 dark:text-amber-200 pt-1">
                                المرجع المسجل للدورة ({cycle.reference_snapshot.period_label || 'المعدل الدراسي'}):{' '}
                                {cycle.reference_snapshot.reference_average_20.toFixed(2)} / 20
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700">
                              <span className="text-[11px] text-slate-500 block">
                                معدل الدورة التجريبية (من 20)
                              </span>
                              <div className="flex items-baseline gap-1.5 mt-1">
                                <span className="text-xl font-black text-slate-900 dark:text-white">
                                  {cycle.average_20 !== null ? cycle.average_20.toFixed(2) : '—'}
                                </span>
                                <span className="text-xs font-bold text-slate-400">/ 20</span>
                              </div>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                                التقدير: {cycle.category_label}
                              </span>
                            </div>

                            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700">
                              <span className="text-[11px] text-slate-500 block">
                                {cycle.reference_comparison?.period_label || 'المعدل الدراسي المرجعي'}
                              </span>
                              {cycle.reference_comparison ? (
                                <>
                                  <div className="flex items-baseline gap-1.5 mt-1">
                                    <span className="text-xl font-black text-slate-900 dark:text-white">
                                      {cycle.reference_comparison.reference_average_20.toFixed(2)}
                                    </span>
                                    <span className="text-xs font-bold text-slate-400">/ 20</span>
                                  </div>
                                  <div className="mt-1">
                                    {renderTrendBadge(
                                      cycle.reference_comparison.trend_key,
                                      cycle.reference_comparison.trend_label || 'الفارق مقابل المرجع',
                                      cycle.reference_comparison.diff_points
                                    )}
                                  </div>
                                </>
                              ) : (
                                <p className="text-xs font-bold text-slate-400 mt-2">
                                  غير مرصود لهذه الفترة
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* المقارنة مع الدورة المنشورة السابقة (إن وجدت) */}
                        {prevComp && (
                          <div
                            data-testid={`parent-prev-comparison-${cycle.cycle_id}`}
                            className="rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/70 p-3 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-indigo-950 dark:text-indigo-200">
                                المقارنة مع «{prevComp.previous_cycle_name}»:
                              </span>
                              {prevComp.overall_comparable && prevComp.diff_points !== null
                                ? renderTrendBadge(
                                    prevComp.trend_key,
                                    prevComp.trend_label,
                                    prevComp.diff_points
                                  )
                                : renderTrendBadge(
                                    prevComp.trend_key,
                                    prevComp.trend_label,
                                    prevComp.common_weighted_diff_points ?? null
                                  )}
                            </div>

                            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                              {prevComp.scope_label}
                            </p>

                            {prevComp.comparison_scope === 'common_subjects_only' &&
                              prevComp.common_subjects.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                  {prevComp.common_subjects.map((cs) => (
                                    <div
                                      key={cs.subject_code}
                                      className="rounded-xl bg-white dark:bg-slate-900 px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-[11px]"
                                    >
                                      <span className="font-bold text-slate-800 dark:text-slate-200">
                                        {cs.subject_name} ({cs.previous_score_20.toFixed(2)} ←{' '}
                                        {cs.current_score_20.toFixed(2)})
                                      </span>
                                      {renderTrendBadge(cs.trend_key, cs.trend_label, cs.diff_points)}
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>
                        )}

                        {/* أعمدة مقارنة المواد والأعداد الأصلية والموحدة (/20) */}
                        <div className="space-y-2">
                          <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                            تفصيل ومقارنة المواد ({cycle.subjects.length}):
                          </h4>
                          <div className="space-y-2.5">
                            {cycle.subjects.map((sub) => {
                              const isPresent =
                                sub.attendance_status === 'present' && sub.raw_score !== null;
                              const currPct =
                                isPresent && sub.normalized_score_20 !== null
                                  ? Math.min(100, Math.max(0, (sub.normalized_score_20 / 20) * 100))
                                  : 0;
                              const prevPct =
                                sub.previous_score_20 !== null && sub.previous_score_20 !== undefined
                                  ? Math.min(100, Math.max(0, (sub.previous_score_20 / 20) * 100))
                                  : null;

                              return (
                                <div
                                  key={sub.subject_id}
                                  className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-3 border border-slate-200/80 dark:border-slate-700 space-y-2"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                                        {sub.subject_name}
                                      </p>
                                      <p className="text-[11px] text-slate-500 mt-0.5">
                                        السلم الأصلي: /{sub.max_score} • الضارب: {sub.coefficient}
                                      </p>
                                    </div>

                                    <div className="text-left">
                                      {isPresent ? (
                                        <div>
                                          <span className="text-sm font-black text-slate-900 dark:text-white">
                                            {sub.raw_score}
                                          </span>
                                          <span className="text-[11px] text-slate-400 font-bold">
                                            {' '}
                                            / {sub.max_score}
                                          </span>
                                          {sub.is_non_20_scale && sub.normalized_score_20 !== null && (
                                            <span className="block text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold">
                                              الموحد: {sub.normalized_score_20.toFixed(2)} / 20
                                            </span>
                                          )}
                                        </div>
                                      ) : (
                                        <span className="px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                                          {sub.attendance_label}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* أعمدة المقارنة البصرية للمادة على سلم /20 */}
                                  {isPresent && sub.normalized_score_20 !== null && (
                                    <div className="space-y-1.5 pt-1">
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                          <span>العدد الموحد الحالي (/20)</span>
                                          <span>{sub.normalized_score_20.toFixed(2)} / 20</span>
                                        </div>
                                        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                          <div
                                            className="h-full rounded-full bg-indigo-600"
                                            style={{ width: `${currPct}%` }}
                                          />
                                        </div>
                                      </div>

                                      {prevPct !== null && sub.previous_score_20 !== null && (
                                        <div className="space-y-1">
                                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                            <span>
                                              {sub.previous_cycle_name || 'الدورة السابقة'} (/20)
                                            </span>
                                            <span>{sub.previous_score_20?.toFixed(2)} / 20</span>
                                          </div>
                                          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                            <div
                                              className="h-full rounded-full bg-slate-400 dark:bg-slate-500"
                                              style={{ width: `${prevPct}%` }}
                                            />
                                          </div>
                                        </div>
                                      )}

                                      {sub.trend_label && (
                                        <div className="flex items-center justify-between pt-0.5">
                                          <span className="text-[10px] text-slate-500">
                                            مقارنة بالدورة السابقة:
                                          </span>
                                          {renderTrendBadge(
                                            sub.trend_key,
                                            sub.trend_label,
                                            sub.diff_vs_prev_points
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Section average if enabled by admin and >= 5 complete students */}
                        {cycle.section_average_20 !== null && (
                          <div
                            data-testid={`parent-section-avg-${cycle.cycle_id}`}
                            className="rounded-xl bg-slate-100 dark:bg-slate-700/50 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-between"
                          >
                            <span>معدل القسم المعتمد في هذه الدورة:</span>
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {cycle.section_average_20.toFixed(2)} / 20
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
