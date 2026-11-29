import { useState, useEffect, useCallback } from 'react';
import {
  Award,
  RefreshCw,
  AlertCircle,
  BookOpen,
  BarChart3,
  FileSpreadsheet,
  HeartHandshake,
  UserX,
  Clock,
} from 'lucide-react';
import {
  mockExamService,
  type TeacherAssignmentGroup,
  type MockExamScoreSheetResponse,
} from '@/services/mockExamService';
import MobileScoreSheetEditor from '@/components/mockExams/MobileScoreSheetEditor';
import { useAppStore } from '@/store/useAppStore';

type TeacherTab = 'scoring' | 'statistics';

interface TeacherSubjectStatistic {
  subject_id: number;
  subject_code: string;
  subject_name: string;
  max_score: number;
  coefficient: number;
  total_enrolled_count: number;
  complete_count: number;
  absent_count: number;
  unentered_count: number;
  avg_score_20: number | null;
  avg_score_label: string;
  pass_count: number;
  fail_count: number;
  pass_rate_percent: number | null;
  pass_rate_label: string;
  distribution: {
    excellent_count: number;
    good_count: number;
    pass_band_count: number;
    below_threshold_count: number;
  };
}

interface NeedsSupportStudentItem {
  enrollment_id: number;
  student_id: number;
  student_code: string | null;
  student_name: string;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  raw_score: number;
  max_score: number;
  normalized_score_20: number;
  previous_cycle_name: string | null;
  previous_score_20: number | null;
  diff_points: number | null;
  reasons: Array<{ code: string; label: string }>;
  reason_summary: string;
}

interface SeparateStatusStudentItem {
  enrollment_id: number;
  student_id: number;
  student_code: string | null;
  student_name: string;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  attendance_status: string;
  status_label: string;
}

interface TeacherStatisticsPayload {
  cycle: {
    id: number;
    cycle_number: number;
    name: string;
    level_name: string;
    status: string;
    data_status: string;
    data_status_label: string;
    last_updated_at: string | null;
    pass_threshold_20: number;
    support_drop_threshold_20: number;
  };
  section: {
    id: number;
    name: string;
    code: string;
  };
  selected_subject_id: number;
  subject_statistics: TeacherSubjectStatistic[];
  follow_up_groups: {
    needs_support_count: number;
    absent_count: number;
    incomplete_entry_count: number;
    needs_support: NeedsSupportStudentItem[];
    absent: SeparateStatusStudentItem[];
    incomplete_entry: SeparateStatusStudentItem[];
    separation_note: string;
  };
}

export default function TeacherMockExamsPage() {
  const isOffline = useAppStore((s) => s.isOffline);
  const [activeTab, setActiveTab] = useState<TeacherTab>('scoring');
  const [assignments, setAssignments] = useState<TeacherAssignmentGroup[]>([]);
  const [selectedGroupIdx, setSelectedGroupIdx] = useState<number>(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [sheet, setSheet] = useState<MockExamScoreSheetResponse | null>(null);
  const [stats, setStats] = useState<TeacherStatisticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await mockExamService.getTeacherAssignedSubjects();
      const list = res.assignments || [];
      setAssignments(list);
      if (list.length > 0) {
        setSelectedGroupIdx(0);
        setSelectedSubjectId(list[0].subjects[0]?.subject_id ?? null);
      } else {
        setSelectedSubjectId(null);
        setSheet(null);
        setStats(null);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تحميل المواد المسندة إليك في التجريبيات.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const currentGroup = assignments[selectedGroupIdx] || null;

  const loadScoreSheet = useCallback(async () => {
    if (!currentGroup || !selectedSubjectId) {
      setSheet(null);
      return;
    }
    setSheetLoading(true);
    setError(null);
    try {
      const data = await mockExamService.getTeacherScoreSheet(
        currentGroup.cycle_id,
        currentGroup.section_id,
        selectedSubjectId
      );
      setSheet(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تحميل كشف رصد التلاميذ.');
    } finally {
      setSheetLoading(false);
    }
  }, [currentGroup, selectedSubjectId]);

  const loadTeacherStatistics = useCallback(async () => {
    if (!currentGroup) {
      setStats(null);
      return;
    }
    setStatsLoading(true);
    setError(null);
    try {
      const data = await mockExamService.getTeacherSectionStatistics(
        currentGroup.cycle_id,
        currentGroup.section_id,
        selectedSubjectId ? { subject_id: selectedSubjectId } : undefined
      );
      setStats(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تحميل إحصاءات القسم وقائمة المتابعة.');
    } finally {
      setStatsLoading(false);
    }
  }, [currentGroup, selectedSubjectId]);

  useEffect(() => {
    if (activeTab === 'scoring') {
      void loadScoreSheet();
    } else {
      void loadTeacherStatistics();
    }
  }, [activeTab, loadScoreSheet, loadTeacherStatistics]);

  return (
    <div className="space-y-4 overflow-x-hidden" dir="rtl">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#0e0e16] text-white p-5 border border-amber-500/20 shadow-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold">التجريبيات: الرصد وإحصاءات الأقسام</h1>
              <p className="text-xs text-slate-300 mt-0.5">
                رصد الأعداد وإحصاءات المواد المسندة وقوائم المتابعة التربوية لأقسامك
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void loadAssignments();
              if (activeTab === 'statistics') {
                void loadTeacherStatistics();
              }
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-amber-400 cursor-pointer"
            title="تحديث"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 gap-2 mt-4">
          <button
            type="button"
            data-testid="teacher-tab-scoring"
            onClick={() => setActiveTab('scoring')}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'scoring'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            <span>رصد الأعداد وCSV</span>
          </button>
          <button
            type="button"
            data-testid="teacher-tab-statistics"
            onClick={() => setActiveTab('statistics')}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'statistics'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span>إحصاءات أقسامي ومتابعة الدعم</span>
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
          جارٍ تحميل المواد المسندة...
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-700 space-y-2">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-extrabold text-slate-800 dark:text-white">
            لا توجد مواد تجريبية مسندة إلى حسابك حالياً
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            يظهر هنا فقط رصد وإحصاءات المواد والأقسام التي تم إسنادها إلى حسابك في الدورات التجريبية الجارية.
          </p>
        </div>
      ) : (
        <>
          {/* Cycle + Section + Subject Selector */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                1. اختر الدورة والقسم المسند:
              </label>
              <select
                value={selectedGroupIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setSelectedGroupIdx(idx);
                  const grp = assignments[idx];
                  setSelectedSubjectId(grp?.subjects[0]?.subject_id ?? null);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-white"
              >
                {assignments.map((grp, idx) => (
                  <option key={`${grp.cycle_id}-${grp.section_id}`} value={idx}>
                    {grp.cycle_name} — {grp.level_name} (القسم {grp.section_name}){' '}
                    {grp.cycle_status === 'published' ? '• [منشورة]' : '• [مسودة]'}
                  </option>
                ))}
              </select>
            </div>

            {currentGroup && (
              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                  2. اختر المادة المسندة:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentGroup.subjects.map((sub) => {
                    const active = sub.subject_id === selectedSubjectId;
                    return (
                      <button
                        key={sub.subject_id}
                        type="button"
                        onClick={() => setSelectedSubjectId(sub.subject_id)}
                        className={`p-2.5 rounded-xl border text-right text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0e0e16] text-amber-400 border-amber-500/40'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>{sub.subject_name}</span>
                          <span className="text-[11px] opacity-80">
                            /{sub.max_score} • ضارب {sub.coefficient}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {activeTab === 'scoring' ? (
            sheetLoading ? (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 text-center text-xs font-bold text-slate-500">
                جارٍ تحميل كشف تلاميذ القسم...
              </div>
            ) : (
              sheet &&
              currentGroup &&
              selectedSubjectId && (
                <MobileScoreSheetEditor
                  sheet={sheet}
                  readOnly={isOffline || currentGroup.cycle_status !== 'draft'}
                  isTeacherMode={true}
                  onSaveRow={(payload) =>
                    mockExamService.saveTeacherStudentScore(
                      currentGroup.cycle_id,
                      currentGroup.section_id,
                      selectedSubjectId,
                      payload
                    )
                  }
                  onDownloadCsvTemplate={() =>
                    mockExamService.downloadTeacherSubjectCsvTemplate(
                      currentGroup.cycle_id,
                      currentGroup.section_id,
                      selectedSubjectId
                    )
                  }
                  onImportCsv={(payload) =>
                    mockExamService.importTeacherSubjectCsv(
                      currentGroup.cycle_id,
                      currentGroup.section_id,
                      selectedSubjectId,
                      payload
                    )
                  }
                  onSheetUpdated={loadScoreSheet}
                />
              )
            )
          ) : statsLoading ? (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 text-center text-xs font-bold text-slate-500">
              جارٍ تحميل إحصاءات المادة وقوائم المتابعة...
            </div>
          ) : (
            stats && (
              <div className="space-y-4" data-testid="teacher-statistics-view">
                {/* حالة البيانات وتوقيت التحديث */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-xl font-extrabold ${
                        stats.cycle.data_status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      حالة البيانات: {stats.cycle.data_status_label}
                    </span>
                    <span className="font-bold text-slate-600 dark:text-slate-300">
                      القسم: {stats.section.name}
                    </span>
                  </div>
                  {stats.cycle.last_updated_at && (
                    <span className="text-[11px] text-slate-500">
                      آخر تحديث:{' '}
                      {new Date(stats.cycle.last_updated_at).toLocaleString('ar-TN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  )}
                </div>

                {/* ملخص إحصاءات المواد المسندة */}
                {stats.subject_statistics.map((subStat) => (
                  <div
                    key={subStat.subject_id}
                    className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-2.5">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          إحصاءات مادة {subStat.subject_name} — القسم {stats.section.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          السلم الأصلي: /{subStat.max_score} • الضارب: {subStat.coefficient} • المسجلون:{' '}
                          {subStat.total_enrolled_count}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700">
                        <span className="text-[11px] text-slate-500 block">
                          متوسط المادة الموحد (/20)
                        </span>
                        <p className="text-base font-black text-slate-900 dark:text-white mt-1">
                          {subStat.avg_score_label}
                        </p>
                        <span className="text-[10px] text-slate-500">
                          للنتائج الحاضرة المكتملة ({subStat.complete_count})
                        </span>
                      </div>

                      <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700">
                        <span className="text-[11px] text-slate-500 block">
                          نسبة النجاح (≥ {stats.cycle.pass_threshold_20})
                        </span>
                        <p className="text-base font-black text-indigo-700 dark:text-indigo-300 mt-1">
                          {subStat.pass_rate_label}
                        </p>
                        <span className="text-[10px] text-slate-500">
                          الناجحون ({subStat.pass_count}) ÷ المكتملون ({subStat.complete_count})
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] font-bold">
                      <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 py-2 px-2">
                        ممتاز: {subStat.distribution.excellent_count}
                      </div>
                      <div className="rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 py-2 px-2">
                        حسن: {subStat.distribution.good_count}
                      </div>
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 py-2 px-2">
                        متوسط: {subStat.distribution.pass_band_count}
                      </div>
                      <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 py-2 px-2">
                        دون العتبة: {subStat.distribution.below_threshold_count}
                      </div>
                    </div>
                  </div>
                ))}

                {/* تنبيه فصل القوائم الثلاث */}
                <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 p-3 text-[11px] font-bold text-indigo-950 dark:text-indigo-200">
                  {stats.follow_up_groups.separation_note}
                </div>

                {/* 1. قائمة المتابعة بمن يحتاجون دعماً (مع بيان السبب الموثق) */}
                <div
                  data-testid="teacher-followup-needs-support"
                  className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-rose-200 dark:border-rose-800/70 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HeartHandshake className="w-4 h-4 text-rose-600 shrink-0" />
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        1. قائمة المتابعة بمن يحتاجون دعماً ({stats.follow_up_groups.needs_support_count})
                      </h3>
                    </div>
                    <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg">
                      حاضرون بأعداد فعلية فقط
                    </span>
                  </div>

                  {stats.follow_up_groups.needs_support.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">
                      لا يوجد تلاميذ حاضرون ضمن مؤشر الحاجة إلى دعم في هذه المادة حالياً.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {stats.follow_up_groups.needs_support.map((item) => (
                        <div
                          key={`${item.enrollment_id}-${item.subject_id}`}
                          className="rounded-2xl bg-rose-50/50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {item.student_name}
                            </span>
                            <span className="text-xs font-black text-rose-700 dark:text-rose-300">
                              {item.raw_score} / {item.max_score}{' '}
                              {item.max_score !== 20 ? `(${item.normalized_score_20.toFixed(2)} / 20)` : ''}
                            </span>
                          </div>
                          <div className="space-y-1">
                            {item.reasons.map((r, rIdx) => (
                              <p
                                key={rIdx}
                                className="text-[11px] font-bold text-rose-800 dark:text-rose-200"
                              >
                                • السبب: {r.label}
                              </p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. قائمة الغياب (منفصلة عن مؤشر يحتاج دعماً) */}
                <div
                  data-testid="teacher-followup-absent"
                  className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-amber-200 dark:border-amber-800/70 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserX className="w-4 h-4 text-amber-600 shrink-0" />
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        2. حالات الغياب المنفصلة ({stats.follow_up_groups.absent_count})
                      </h3>
                    </div>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg">
                      لا تُحتسب صفراً ولا تُدمج مع المتعثرين
                    </span>
                  </div>

                  {stats.follow_up_groups.absent.length === 0 ? (
                    <p className="text-xs text-slate-500 py-1">لا توجد حالات غياب مسجلة في هذه المادة.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {stats.follow_up_groups.absent.map((item) => (
                        <div
                          key={`${item.enrollment_id}-${item.subject_id}`}
                          className="rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-bold text-slate-900 dark:text-white">
                            {item.student_name}
                          </span>
                          <span className="font-extrabold text-amber-800 dark:text-amber-300">
                            {item.status_label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. قائمة الرصد غير المكتمل (منفصلة عن مؤشر يحتاج دعماً) */}
                <div
                  data-testid="teacher-followup-incomplete"
                  className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-600 shrink-0" />
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        3. رصد غير مكتمل — لم يُدخل عدد بعد ({stats.follow_up_groups.incomplete_entry_count})
                      </h3>
                    </div>
                  </div>

                  {stats.follow_up_groups.incomplete_entry.length === 0 ? (
                    <p className="text-xs text-emerald-700 font-bold py-1">
                      اكتمل رصد جميع تلاميذ القسم في هذه المادة.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {stats.follow_up_groups.incomplete_entry.map((item) => (
                        <div
                          key={`${item.enrollment_id}-${item.subject_id}`}
                          className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {item.student_name}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            {item.status_label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
