import { useState, useEffect, useCallback } from 'react';
import {
  Award,
  CheckCircle2,
  Lock,
  Calendar,
  Send,
  History,
  BookOpen,
  Settings,
  Download,
  Upload,
  Plus,
  BarChart3,
  PieChart,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import {
  mockExamService,
  type MockExamCycleItem,
  type MockExamScoreSheetResponse,
  type CsvImportResult,
} from '@/services/mockExamService';
import MobileScoreSheetEditor from '@/components/mockExams/MobileScoreSheetEditor';

type AdminMockTab = 'scoring' | 'reference' | 'publish' | 'statistics' | 'setup';

/**
 * مخطط Donut SVG خفيف لتوزيع النتائج المكتملة فقط عبر الفئات المعتمدة،
 * مع فصل النواقص (النتائج الجزئية / غير المرصودة) والغياب بشكل صريح وعدم دمجها في شريحة الضعف.
 */
function AdminCompleteDonutChart({
  completeTotal,
  segments,
}: {
  completeTotal: number;
  segments: Array<{
    key: string;
    label: string;
    short_label: string;
    count: number;
    percent: number;
    color: string;
    pattern: string;
  }>;
}) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let accumulatedPercent = 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
      <div className="flex justify-center">
        <svg
          viewBox="0 0 140 140"
          className="w-36 h-36 block"
          role="img"
          aria-label={`مخطط دائري لتوزيع النتائج المكتملة وعددها ${completeTotal}`}
        >
          <title>توزيع النتائج المكتملة عبر الفئات المعتمدة</title>
          <desc>
            يعرض توزيع النتائج المكتملة فقط (إجمالي {completeTotal}) بين ممتاز وحسن ومتوسط ودون المعدل، مع استبعاد النواقص والغياب من الحلقة.
          </desc>

          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="16"
          />

          {completeTotal > 0 &&
            segments.map((seg) => {
              if (seg.count <= 0) return null;
              const segFraction = seg.count / completeTotal;
              const dashLength = segFraction * circumference;
              const dashOffset = -accumulatedPercent * circumference;
              accumulatedPercent += segFraction;

              return (
                <circle
                  key={seg.key}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 70 70)"
                />
              );
            })}

          <text
            x="70"
            y="66"
            textAnchor="middle"
            fontSize="16"
            fontWeight="900"
            fill="#0f172a"
          >
            {completeTotal}
          </text>
          <text
            x="70"
            y="82"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="bold"
            fill="#64748b"
          >
            نتيجة مكتملة
          </text>
        </svg>
      </div>

      <div className="space-y-2">
        {segments.map((seg) => (
          <div
            key={seg.key}
            className="rounded-xl bg-slate-50 dark:bg-slate-900 px-3 py-2 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-sm shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">{seg.label}</span>
            </div>
            <span className="font-extrabold text-slate-900 dark:text-white">
              {seg.count} ({seg.percent.toFixed(1)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminMockExamsPage() {
  const { isPrimaryAdmin, hasPermission, isViewOnly } = useAuthStore();
  const canManage = isPrimaryAdmin() || (hasPermission('manage_mock_exams') && !isViewOnly());
  const canView =
    canManage ||
    hasPermission('view_mock_exam_statistics') ||
    hasPermission('manage_mock_exams');

  const [activeTab, setActiveTab] = useState<AdminMockTab>('scoring');
  const [cycles, setCycles] = useState<MockExamCycleItem[]>([]);
  const [levelsConfig, setLevelsConfig] = useState<any[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState<number | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Tab 1: Score Sheet
  const [scoreSheet, setScoreSheet] = useState<MockExamScoreSheetResponse | null>(null);
  const [loadingSheet, setLoadingSheet] = useState(false);

  // Tab 2: Reference Averages
  const [refData, setRefData] = useState<any | null>(null);
  const [refDrafts, setRefDrafts] = useState<Record<number, string>>({});
  const [refSavingId, setRefSavingId] = useState<number | null>(null);
  const [refCsvContent, setRefCsvContent] = useState('');
  const [refCsvResult, setRefCsvResult] = useState<CsvImportResult | null>(null);
  const [showRefCsvBox, setShowRefCsvBox] = useState(false);

  // Tab 3: Publish Preview & Audits
  const [publishPreview, setPublishPreview] = useState<any | null>(null);
  const [audits, setAudits] = useState<any[]>([]);
  const [publishing, setPublishing] = useState(false);

  // Tab 4: Statistics & Comparisons (Stage 3)
  const [statsData, setStatsData] = useState<any | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsScopeSectionId, setStatsScopeSectionId] = useState<number>(0);
  const [statsScopeSubjectId, setStatsScopeSubjectId] = useState<number>(0);

  // Tab 4: Create Cycle / Subject Form
  const [newCycleLevelId, setNewCycleLevelId] = useState<number>(0);
  const [newCycleNumber, setNewCycleNumber] = useState<number>(1);
  const [newCycleName, setNewCycleName] = useState<string>('');
  const [newCycleRefPeriod, setNewCycleRefPeriod] = useState<string>('term_1');
  const [newSubCode, setNewSubCode] = useState<string>('math');
  const [newSubName, setNewSubName] = useState<string>('الرياضيات');
  const [newSubMax, setNewSubMax] = useState<string>('20');
  const [newSubCoeff, setNewSubCoeff] = useState<string>('1');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const selectedCycle = cycles.find((c) => c.id === selectedCycleId) || null;

  const loadCyclesAndConfigs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cyclesRes, cfgRes] = await Promise.all([
        mockExamService.getCycles(),
        mockExamService.getLevelConfigs(),
      ]);
      const list = cyclesRes.cycles || [];
      setCycles(list);
      setLevelsConfig(cfgRes.levels || []);
      if (cfgRes.levels?.length > 0 && !newCycleLevelId) {
        setNewCycleLevelId(cfgRes.levels[0].level_id);
      }

      if (list.length > 0) {
        const curCycle = list.find((c) => c.id === selectedCycleId) || list[0];
        setSelectedCycleId(curCycle.id);

        const firstSec = curCycle.sections?.[0]?.id ?? null;
        setSelectedSectionId((prev) =>
          curCycle.sections?.some((s) => s.id === prev) ? prev : firstSec
        );

        const firstSub = curCycle.subjects?.find((s) => s.is_active)?.id ?? null;
        setSelectedSubjectId((prev) =>
          curCycle.subjects?.some((s) => s.id === prev && s.is_active) ? prev : firstSub
        );
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تحميل بيانات التجريبيات.');
    } finally {
      setLoading(false);
    }
  }, [selectedCycleId, newCycleLevelId]);

  useEffect(() => {
    if (canView) {
      void loadCyclesAndConfigs();
    }
  }, [canView]);

  const handleCycleChange = (nextCycleId: number) => {
    setSelectedCycleId(nextCycleId);
    const nextCycle = cycles.find((c) => c.id === nextCycleId);
    if (nextCycle) {
      setSelectedSectionId(nextCycle.sections?.[0]?.id ?? null);
      setSelectedSubjectId(nextCycle.subjects?.find((s) => s.is_active)?.id ?? null);
    }
  };

  const loadScoreSheet = useCallback(async () => {
    if (!selectedCycleId || !selectedSectionId || !selectedSubjectId) {
      setScoreSheet(null);
      return;
    }
    setLoadingSheet(true);
    try {
      const data = await mockExamService.getAdminScoreSheet(
        selectedCycleId,
        selectedSectionId,
        selectedSubjectId
      );
      setScoreSheet(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تحميل ورقة الرصد.');
    } finally {
      setLoadingSheet(false);
    }
  }, [selectedCycleId, selectedSectionId, selectedSubjectId]);

  const loadReferenceAverages = useCallback(async () => {
    if (!selectedCycleId || !selectedSectionId) return;
    try {
      const data = await mockExamService.getSectionReferenceAverages(
        selectedCycleId,
        selectedSectionId
      );
      setRefData(data);
      const map: Record<number, string> = {};
      for (const st of data.students || []) {
        map[st.enrollment_id] = st.average_score !== null ? String(st.average_score) : '';
      }
      setRefDrafts(map);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تحميل المعدلات المرجعية.');
    }
  }, [selectedCycleId, selectedSectionId]);

  const loadPublishPreviewAndAudits = useCallback(async () => {
    if (!selectedCycleId) return;
    try {
      const [prevRes, audRes] = await Promise.all([
        mockExamService.getPublishPreview(selectedCycleId),
        mockExamService.getCycleAudits(selectedCycleId),
      ]);
      setPublishPreview(prevRes);
      setAudits(audRes.audits || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تحميل ملخص النشر وسجل التدقيق.');
    }
  }, [selectedCycleId]);

  const loadAdminStatistics = useCallback(async () => {
    if (!selectedCycleId) return;
    setLoadingStats(true);
    setError(null);
    try {
      const cyc = cycles.find((c) => c.id === selectedCycleId);
      const data = await mockExamService.getAdminStatistics({
        academic_year_id: cyc?.academic_year_id,
        level_id: cyc?.level_id,
        cycle_id: selectedCycleId,
        section_id: statsScopeSectionId,
        subject_id: statsScopeSubjectId,
      });
      setStatsData(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تحميل لوحة الإحصاءات والمقارنات.');
    } finally {
      setLoadingStats(false);
    }
  }, [selectedCycleId, cycles, statsScopeSectionId, statsScopeSubjectId]);

  useEffect(() => {
    if (activeTab === 'scoring') {
      void loadScoreSheet();
    } else if (activeTab === 'reference') {
      void loadReferenceAverages();
    } else if (activeTab === 'publish') {
      void loadPublishPreviewAndAudits();
    } else if (activeTab === 'statistics') {
      void loadAdminStatistics();
    }
  }, [
    activeTab,
    loadScoreSheet,
    loadReferenceAverages,
    loadPublishPreviewAndAudits,
    loadAdminStatistics,
  ]);

  const handleSaveRefRow = async (enrollmentId: number, studentId: number) => {
    if (!canManage || !selectedCycleId || !selectedSectionId) return;
    setRefSavingId(enrollmentId);
    try {
      const rawText = (refDrafts[enrollmentId] ?? '').trim().replace(',', '.');
      await mockExamService.saveSectionReferenceAverage(selectedCycleId, selectedSectionId, {
        enrollment_id: enrollmentId,
        student_id: studentId,
        scale_max: 20,
        average_score: rawText === '' ? null : Number(rawText),
      });
      await loadReferenceAverages();
      showToast('تم حفظ المعدل المرجعي للتلميذ.');
    } catch (err: any) {
      const msg = err?.response?.data?.errors
        ? (Object.values(err.response.data.errors).flat()[0] as string)
        : err?.response?.data?.message || 'تعذّر حفظ المعدل المرجعي.';
      alert(msg);
    } finally {
      setRefSavingId(null);
    }
  };

  const handleDownloadRefCsv = async () => {
    if (!selectedCycleId || !selectedSectionId) return;
    const csv = await mockExamService.downloadReferenceCsvTemplate(
      selectedCycleId,
      selectedSectionId
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reference_averages_c${selectedCycleId}_s${selectedSectionId}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRunRefCsv = async (mode: 'preview' | 'commit') => {
    if (!selectedCycleId || !selectedSectionId || !refCsvContent.trim()) return;
    try {
      const res = await mockExamService.importReferenceCsv(selectedCycleId, selectedSectionId, {
        csv_content: refCsvContent,
        mode,
      });
      setRefCsvResult(res);
      if (mode === 'commit' && res.committed) {
        await loadReferenceAverages();
        showToast('تم استيراد المعدلات المرجعية بنجاح.');
      }
    } catch (err: any) {
      if (err?.response?.data?.errors && Array.isArray(err.response.data.errors)) {
        setRefCsvResult(err.response.data);
      } else {
        alert(err?.response?.data?.message || 'تعذّر معالجة ملف CSV.');
      }
    }
  };

  const handlePublishCycle = async () => {
    if (!canManage || !selectedCycleId) return;
    setPublishing(true);
    try {
      const res = await mockExamService.publishCycle(selectedCycleId);
      showToast(res.message || 'تم اعتماد ونشر نتائج الدورة بنجاح.');
      await loadCyclesAndConfigs();
      await loadPublishPreviewAndAudits();
    } catch (err: any) {
      const msg = err?.response?.data?.errors
        ? (Object.values(err.response.data.errors).flat()[0] as string)
        : err?.response?.data?.message || 'تعذّر نشر الدورة.';
      alert(msg);
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleCalendarVisible = async () => {
    if (!canManage || !selectedCycle) return;
    try {
      await mockExamService.updateCycle(selectedCycle.id, {
        is_calendar_visible: !selectedCycle.is_calendar_visible,
      });
      await loadCyclesAndConfigs();
      showToast('تم تحديث حالة ظهور المواعيد في رزنامة الأولياء.');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'تعذّر تحديث الرزنامة.');
    }
  };

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !newCycleLevelId || !newCycleName.trim()) return;
    try {
      await mockExamService.createCycle({
        level_id: newCycleLevelId,
        cycle_number: newCycleNumber,
        name: newCycleName.trim(),
        reference_period_key: newCycleRefPeriod,
      });
      setNewCycleName('');
      await loadCyclesAndConfigs();
      showToast('تم إنشاء الدورة بنجاح.');
    } catch (err: any) {
      const msg = err?.response?.data?.errors
        ? (Object.values(err.response.data.errors).flat()[0] as string)
        : err?.response?.data?.message || 'تعذّر إنشاء الدورة.';
      alert(msg);
    }
  };

  const handleUpsertSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !selectedCycleId || !newSubCode.trim() || !newSubName.trim()) return;
    try {
      await mockExamService.upsertSubject(selectedCycleId, {
        subject_code: newSubCode.trim(),
        subject_name: newSubName.trim(),
        max_score: Number(newSubMax),
        coefficient: Number(newSubCoeff),
      });
      await loadCyclesAndConfigs();
      showToast('تم حفظ المادة في الدورة.');
    } catch (err: any) {
      const msg = err?.response?.data?.errors
        ? (Object.values(err.response.data.errors).flat()[0] as string)
        : err?.response?.data?.message || 'تعذّر حفظ المادة.';
      alert(msg);
    }
  };

  if (!canView) {
    return (
      <div className="p-6 text-center space-y-2" dir="rtl">
        <Lock className="w-8 h-8 text-rose-500 mx-auto" />
        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
          لا يملك حسابك صلاحية الوصول إلى التجريبيات ونتائجها.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-3 py-4 space-y-4 overflow-x-hidden" dir="rtl">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900 dark:text-white">
                التجريبيات ونتائجها
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                رصد الأعداد، استيراد CSV، المعدل المرجعي، واعتماد النشر
              </p>
            </div>
          </div>

          {!canManage && (
            <span className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-bold flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" />
              وضع قراءة فقط
            </span>
          )}
        </div>

        {/* Navigation Sub-Tabs (Zero horizontal scroll) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {[
            { key: 'scoring', label: 'رصد الأعداد وCSV', icon: BookOpen },
            { key: 'reference', label: 'المعدل المرجعي', icon: History },
            { key: 'publish', label: 'النشر والتدقيق', icon: Send },
            { key: 'statistics', label: 'الإحصاءات والمقارنات', icon: BarChart3 },
            { key: 'setup', label: 'الدورات والمواد', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                data-testid={`admin-mock-tab-${tab.key}`}
                onClick={() => setActiveTab(tab.key as AdminMockTab)}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700/70 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Step Selectors: Cycle -> Section -> Subject */}
        {cycles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">1. الدورة:</label>
              <select
                value={selectedCycleId ?? ''}
                onChange={(e) => handleCycleChange(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
              >
                {cycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.level_name}) — {c.status === 'published' ? 'منشورة' : 'مسودة'}
                  </option>
                ))}
              </select>
            </div>

            {(activeTab === 'scoring' || activeTab === 'reference') && selectedCycle && (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">2. القسم:</label>
                <select
                  value={selectedSectionId ?? ''}
                  onChange={(e) => setSelectedSectionId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {(selectedCycle.sections || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      القسم {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeTab === 'scoring' && selectedCycle && (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">3. المادة:</label>
                <select
                  value={selectedSubjectId ?? ''}
                  onChange={(e) => setSelectedSubjectId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {(selectedCycle.subjects || [])
                    .filter((sub) => sub.is_active)
                    .map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.subject_name} (/{sub.max_score} • معامل {sub.coefficient})
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>
        )}
      </div>

      {toast && (
        <div className="bg-emerald-600 text-white rounded-2xl p-3 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/60 border border-rose-200 rounded-2xl p-3 text-xs font-bold text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* TAB 1: SCORING & CSV */}
      {activeTab === 'scoring' && (
        <div>
          {loading || loadingSheet ? (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 text-center text-xs font-bold text-slate-500">
              جارٍ تحميل قائمة التلاميذ...
            </div>
          ) : scoreSheet && selectedCycleId && selectedSectionId && selectedSubjectId ? (
            <MobileScoreSheetEditor
              sheet={scoreSheet}
              readOnly={!canManage}
              onSaveRow={(payload) =>
                mockExamService.saveAdminStudentScore(
                  selectedCycleId,
                  selectedSectionId,
                  selectedSubjectId,
                  payload
                )
              }
              onDownloadCsvTemplate={() =>
                mockExamService.downloadAdminSubjectCsvTemplate(
                  selectedCycleId,
                  selectedSectionId,
                  selectedSubjectId
                )
              }
              onImportCsv={(payload) =>
                mockExamService.importAdminSubjectCsv(
                  selectedCycleId,
                  selectedSectionId,
                  selectedSubjectId,
                  payload
                )
              }
              onSheetUpdated={loadScoreSheet}
            />
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 text-center text-xs font-bold text-slate-500">
              اختر الدورة والقسم والمادة لعرض ورقة الرصد.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REFERENCE ACADEMIC AVERAGES */}
      {activeTab === 'reference' && refData && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  المعدل الدراسي المرجعي — القسم {refData.section_name}
                </h3>
                <p className="text-xs text-slate-500">
                  الفترة المحددة للدورة:{' '}
                  <strong className="text-indigo-600">
                    {refData.reference_period_label || 'غير محددة'}
                  </strong>{' '}
                  • مرصود: {refData.entered_count} / {refData.total_students}
                </p>
              </div>

              {canManage && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadRefCsv}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    قالب CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRefCsvBox((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    استيراد CSV
                  </button>
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-500">
              ملاحظة: القيمة الفارغة لا تتحول إلى صفر، وعند نشر الدورة تُحفظ لقطة المرجع التاريخية بحيث لا تتغير المقارنة المنشورة بصمت.
            </p>

            {showRefCsvBox && canManage && (
              <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2">
                <textarea
                  rows={3}
                  value={refCsvContent}
                  onChange={(e) => setRefCsvContent(e.target.value)}
                  placeholder="enrollment_id,student_name,period_key,scale_max,average_score"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 p-2 text-xs font-mono"
                  dir="ltr"
                />
                {refCsvResult && (
                  <div className="text-xs space-y-1">
                    <p className="font-bold">
                      صالحة: {refCsvResult.valid_rows_count} | أخطاء: {refCsvResult.error_rows_count}
                    </p>
                    {refCsvResult.errors?.map((er, i) => (
                      <p key={i} className="text-rose-600">
                        • {er.message}
                      </p>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleRunRefCsv('preview')}
                    className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-bold"
                  >
                    معاينة
                  </button>
                  <button
                    type="button"
                    disabled={!refCsvResult || !refCsvResult.valid}
                    onClick={() => handleRunRefCsv('commit')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold disabled:opacity-50"
                  >
                    اعتماد الدفعة
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {(refData.students || []).map((st: any) => (
              <div
                key={st.enrollment_id}
                className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-700 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {st.student_name}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {st.student_code || `ID:${st.student_id}`}
                    </p>
                  </div>
                  {st.published_snapshot_20 !== null && (
                    <span className="px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                      لقطة النشر المعتمدة: {st.published_snapshot_20} / 20
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={20}
                    disabled={!canManage}
                    value={refDrafts[st.enrollment_id] ?? ''}
                    onChange={(e) =>
                      setRefDrafts((prev) => ({
                        ...prev,
                        [st.enrollment_id]: e.target.value,
                      }))
                    }
                    placeholder="المعدل من 20 (أو اتركه فارغاً)"
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                  />
                  {canManage && (
                    <button
                      type="button"
                      disabled={refSavingId === st.enrollment_id}
                      onClick={() => handleSaveRefRow(st.enrollment_id, st.student_id)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                    >
                      {refSavingId === st.enrollment_id ? 'جارٍ الحفظ...' : 'حفظ'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PUBLISH PREVIEW & SCORE AUDITS */}
      {activeTab === 'publish' && publishPreview && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  ملخص اكتمال الرصد والغياب والنواقص قبل النشر
                </h3>
                <p className="text-xs text-slate-500">
                  الحالة الحالية:{' '}
                  <strong
                    className={
                      publishPreview.cycle.status === 'published'
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }
                  >
                    {publishPreview.cycle.status === 'published'
                      ? 'منشورة للأولياء'
                      : 'مسودة (مخفية عن الأولياء)'}
                  </strong>
                </p>
              </div>

              {canManage && publishPreview.cycle.status !== 'published' && (
                <button
                  type="button"
                  disabled={publishing || !publishPreview.can_publish}
                  onClick={handlePublishCycle}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {publishing ? 'جارٍ الاعتماد والنشر...' : 'اعتماد ونشر النتائج للأولياء'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-xl p-2.5 font-bold">
                مكتملو الرصد: {publishPreview.overall.complete_students_count} /{' '}
                {publishPreview.overall.total_students}
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 rounded-xl p-2.5 font-bold">
                نتائج جزئية: {publishPreview.overall.partial_students_count}
              </div>
              <div className="bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-xl p-2.5 font-bold">
                خانات لم تُدخل: {publishPreview.overall.pending_cells_count}
              </div>
              <div className="bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 rounded-xl p-2.5 font-bold">
                غياب (بعذر/دون عذر):{' '}
                {publishPreview.overall.absent_excused_cells_count +
                  publishPreview.overall.absent_unexcused_cells_count}
              </div>
              <div className="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded-xl p-2.5 font-bold col-span-2 sm:col-span-2">
                نواقص المعدل المرجعي: {publishPreview.overall.reference_missing_count} تلميذ
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              تنبيه: التلاميذ ذوو النتائج الجزئية (بسبب الغياب أو عدم اكتمال المواد) لا يُعرض لهم معدل مكتمل ولا يُصنّفون نجاحاً أو فشلاً.
            </p>
          </div>

          {/* Audit Logs */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-3">
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <History className="w-4 h-4 text-indigo-600" />
              سجل تدقيق الرصد والتعديلات ({audits.length})
            </h4>

            {audits.length === 0 ? (
              <p className="text-xs text-slate-400">لا توجد أحداث مسجلة بعد في هذه الدورة.</p>
            ) : (
              <div className="space-y-2">
                {audits.map((aud) => (
                  <div
                    key={aud.id}
                    className="rounded-xl p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {aud.student_name || 'اعتماد الدورة'} {aud.subject_name ? `— ${aud.subject_name}` : ''}
                      </span>
                      {aud.is_post_publish && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-bold">
                          تعديل بعد النشر
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      الفاعل: <strong>{aud.actor_name}</strong> • من:{' '}
                      <span>
                        {aud.old_status_label || '-'} ({aud.old_raw_score ?? 'بلا عدد'})
                      </span>{' '}
                      ← إلى:{' '}
                      <strong>
                        {aud.new_status_label || aud.event_type} ({aud.new_raw_score ?? 'بلا عدد'})
                      </strong>
                    </p>
                    {aud.reason && (
                      <p className="text-amber-700 dark:text-amber-300 font-bold">
                        السبب: {aud.reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: STATISTICS & COMPARISONS (STAGE 3) */}
      {activeTab === 'statistics' && (
        <div className="space-y-4" data-testid="admin-statistics-view">
          {/* فلاتر النطاق: القسم (أو المستوى كاملاً) + المادة (أو المعدل العام المرجح) */}
          {selectedCycle && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    نطاق التجميع (المستوى أو القسم):
                  </label>
                  <select
                    data-testid="admin-stats-section-filter"
                    value={statsScopeSectionId}
                    onChange={(e) => setStatsScopeSectionId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value={0}>
                      المستوى كاملاً: {selectedCycle.level_name} (تجميع التلاميذ الفعليين)
                    </option>
                    {(selectedCycle.sections || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        القسم {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    نطاق المادة (المعدل العام المرجح أو مادة محددة):
                  </label>
                  <select
                    data-testid="admin-stats-subject-filter"
                    value={statsScopeSubjectId}
                    onChange={(e) => setStatsScopeSubjectId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value={0}>المعدل العام المرجح للدورة (/20)</option>
                    {(selectedCycle.subjects || [])
                      .filter((sub) => sub.is_active)
                      .map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          مادة: {sub.subject_name} (/{sub.max_score} • ضارب {sub.coefficient})
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {loadingStats ? (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 text-center text-xs font-bold text-slate-500">
              جارٍ تحميل الإحصاءات والمقارنات المحسوبة...
            </div>
          ) : statsData?.has_cycles ? (
            <>
              {/* شريط حالة البيانات وتوقيت آخر تحديث */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    data-testid="admin-stats-data-status"
                    className={`px-2.5 py-1 rounded-xl font-extrabold ${
                      statsData.cycle_meta.data_status === 'published'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    حالة البيانات: {statsData.cycle_meta.data_status_label}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {statsData.scope_summary.scope_label} — {statsData.scope_summary.subject_scope_label}
                  </span>
                </div>
                {statsData.cycle_meta.last_updated_at && (
                  <span className="text-[11px] text-slate-500">
                    توقيت آخر تحديث:{' '}
                    {new Date(statsData.cycle_meta.last_updated_at).toLocaleString('ar-TN', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </span>
                )}
              </div>

              {/* بطاقات المؤشرات الأساسية ونسبة النجاح */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  data-testid="admin-stats-pass-rate-card"
                  className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2"
                >
                  <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300 block">
                    نسبة النجاح للنتائج المكتملة (العتبة ≥ {statsData.cycle_meta.pass_threshold_20} / 20)
                  </span>
                  <p className="text-2xl font-black text-indigo-700 dark:text-indigo-300">
                    {statsData.pass_rate.display_label}
                  </p>
                  <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {statsData.pass_rate.formula_explanation}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    النتائج غير المكتملة والغياب المستبعدة من المقام:{' '}
                    <strong>{statsData.pass_rate.incomplete_excluded_count}</strong>
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2">
                  <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300 block">
                    المتوسط الموحد على سلم /20
                  </span>
                  <p className="text-2xl font-black text-slate-900 dark:text-white">
                    {statsData.scope_summary.avg_score_label}
                  </p>
                  <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    المسجلون: {statsData.scope_summary.total_enrolled_count} • المكتملون:{' '}
                    {statsData.scope_summary.complete_count}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {statsData.scope_summary.aggregation_basis}
                  </p>
                </div>
              </div>

              {/* مخطط Donut لتوزيع النتائج المكتملة + فصل النواقص والغياب */}
              <div
                data-testid="admin-stats-donut-card"
                className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4"
              >
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2.5">
                  <PieChart className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      توزيع النتائج المكتملة عبر الفئات المعتمدة ({statsData.donut_distribution.complete_total})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      مخطط Donut خفيف للنتائج المكتملة القابلة للتقييم فقط
                    </p>
                  </div>
                </div>

                <AdminCompleteDonutChart
                  completeTotal={statsData.donut_distribution.complete_total}
                  segments={statsData.donut_distribution.segments}
                />

                {/* عرض النواقص والغياب بشكل منفصل تماماً خارج شريحة الضعف */}
                <div
                  data-testid="admin-stats-separate-noncomplete"
                  className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3.5 space-y-2"
                >
                  <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                    النواقص والغياب (منفصلة تماماً عن شرائح النتائج المكتملة ولا تُدمج في شريحة الضعف):
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
                    <div className="bg-white dark:bg-slate-900 rounded-xl py-2 px-2 border border-amber-200">
                      نتائج جزئية: {statsData.separate_non_complete.partial_count}
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-xl py-2 px-2 border border-amber-200">
                      غياب كامل: {statsData.separate_non_complete.absent_count}
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-xl py-2 px-2 border border-amber-200">
                      لم يُدخل بعد: {statsData.separate_non_complete.unentered_count}
                    </div>
                  </div>
                </div>
              </div>

              {/* مقارنة الأقسام وتجميع المستوى */}
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  مقارنة الأقسام وتجميع المستوى (/20)
                </h3>
                <div className="space-y-2">
                  {(statsData.sections_comparison || []).map((sec: any) => {
                    const barPct =
                      sec.avg_score_20 !== null
                        ? Math.min(100, Math.max(0, (sec.avg_score_20 / 20) * 100))
                        : 0;
                    return (
                      <div
                        key={sec.section_id}
                        className={`rounded-2xl p-3 border space-y-1.5 ${
                          sec.is_level_aggregate
                            ? 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {sec.section_name}
                          </span>
                          <span className="font-black text-indigo-700 dark:text-indigo-300">
                            المتوسط: {sec.avg_score_label} • النجاح: {sec.pass_rate_label}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>
                            المكتملون: {sec.complete_count} / {sec.total_enrolled_count}
                          </span>
                          <span>
                            الناجحون: {sec.pass_count} • جزئي: {sec.partial_count} • غياب:{' '}
                            {sec.absent_count}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* مقارنة المواد داخل النطاق المحدد */}
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  مقارنة المواد المقررة في الدورة (/20)
                </h3>
                <div className="space-y-2">
                  {(statsData.subjects_comparison || []).map((sub: any) => {
                    const barPct =
                      sub.avg_score_20 !== null
                        ? Math.min(100, Math.max(0, (sub.avg_score_20 / 20) * 100))
                        : 0;
                    return (
                      <div
                        key={sub.subject_id}
                        className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {sub.subject_name} (/{sub.max_score} • ضارب {sub.coefficient})
                          </span>
                          <span className="font-black text-slate-900 dark:text-white">
                            المتوسط الموحد: {sub.avg_score_label} • النجاح: {sub.pass_rate_label}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>حاضرون مكتملون: {sub.complete_count}</span>
                          <span>
                            غياب: {sub.absent_count} • لم يُدخل: {sub.unentered_count}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* مقارنة الدورات داخل المستوى */}
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  مقارنة الدورات التجريبية عبر الزمن
                </h3>
                <div className="space-y-2.5">
                  {(statsData.cycles_comparison || []).map((cycItem: any) => {
                    const vs = cycItem.vs_previous_cycle;
                    return (
                      <div
                        key={cycItem.cycle_id}
                        className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {cycItem.cycle_name}
                            </span>{' '}
                            <span className="px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-[10px] font-bold">
                              {cycItem.data_status_label}
                            </span>
                          </div>
                          <span className="font-black text-indigo-700 dark:text-indigo-300">
                            المتوسط: {cycItem.avg_score_label} • النجاح: {cycItem.pass_rate_label}
                          </span>
                        </div>

                        {vs && (
                          <div className="rounded-xl bg-white dark:bg-slate-800 p-2.5 border border-slate-200 dark:border-slate-700 space-y-1.5 text-[11px]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-slate-700 dark:text-slate-200">
                                {vs.scope_label}
                              </span>
                              {vs.overall_comparable && vs.diff_points !== null ? (
                                <span
                                  className={`inline-flex items-center gap-1 font-extrabold ${
                                    vs.diff_points > 0
                                      ? 'text-emerald-600'
                                      : vs.diff_points < 0
                                        ? 'text-rose-600'
                                        : 'text-slate-600'
                                  }`}
                                >
                                  {vs.diff_points > 0 ? (
                                    <TrendingUp className="w-3 h-3" />
                                  ) : vs.diff_points < 0 ? (
                                    <TrendingDown className="w-3 h-3" />
                                  ) : (
                                    <Minus className="w-3 h-3" />
                                  )}
                                  {vs.trend_label} ({vs.diff_points > 0 ? '+' : ''}
                                  {vs.diff_points.toFixed(2)} نقطة)
                                </span>
                              ) : (
                                <span className="font-extrabold text-amber-700 dark:text-amber-300">
                                  {vs.trend_label}
                                </span>
                              )}
                            </div>

                            {vs.comparison_scope === 'common_subjects_only' &&
                              vs.common_subjects?.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                  {vs.common_subjects.map((cs: any) => (
                                    <div
                                      key={cs.subject_code}
                                      className="rounded-lg bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 border border-slate-200 flex items-center justify-between gap-2"
                                    >
                                      <span className="font-bold">
                                        {cs.subject_name}: {cs.previous_avg_20.toFixed(2)} ←{' '}
                                        {cs.current_avg_20.toFixed(2)}
                                      </span>
                                      <span className="font-extrabold text-indigo-700">
                                        {cs.trend_label} ({cs.diff_points > 0 ? '+' : ''}
                                        {cs.diff_points.toFixed(2)})
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 text-center text-xs font-bold text-slate-500">
              لا توجد بيانات إحصائية متاحة لهذه الدورة حالياً.
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SETUP CYCLES & SUBJECTS */}
      {activeTab === 'setup' && (
        <div className="space-y-4">
          {selectedCycle && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    مواد الدورة: {selectedCycle.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    رزنامة الأولياء:{' '}
                    <strong>{selectedCycle.is_calendar_visible ? 'ظاهرة' : 'مخفية'}</strong> (منفصلة عن نشر النتائج)
                  </p>
                </div>

                {canManage && (
                  <button
                    type="button"
                    onClick={handleToggleCalendarVisible}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    {selectedCycle.is_calendar_visible ? 'إخفاء من الرزنامة' : 'إظهار في الرزنامة'}
                  </button>
                )}
              </div>

              {selectedCycle.is_scoring_locked && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 p-2.5 text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 shrink-0" />
                  تم قفل تعديل سلم المواد ومعاملاتها وإضافة مواد جديدة لوجود أعداد مرصودة في الدورة، حفاظاً على سلامة النتائج المحسوبة.
                </div>
              )}

              <div className="space-y-2">
                {selectedCycle.subjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {sub.subject_name}
                      </span>{' '}
                      <span className="text-slate-400 font-mono">({sub.subject_code})</span>
                      <p className="text-slate-500 mt-0.5">
                        السلم: /{sub.max_score} • المعامل: {sub.coefficient} • أعداد مرصودة:{' '}
                        {sub.entered_scores_count ?? 0}
                      </p>
                    </div>
                    {sub.is_scoring_locked && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        السلم والمعامل مقفلان
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {canManage && !selectedCycle.is_scoring_locked && (
                <form onSubmit={handleUpsertSubject} className="pt-2 border-t border-slate-200 space-y-2">
                  <p className="text-xs font-extrabold">إضافة / تحديث مادة في الدورة (الإعلامية والتربية التكنولوجية منفصلتان):</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newSubCode}
                      onChange={(e) => setNewSubCode(e.target.value)}
                      placeholder="المعرّف (مثل math أو computer_science)"
                      className="rounded-xl border px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={newSubName}
                      onChange={(e) => setNewSubName(e.target.value)}
                      placeholder="اسم المادة"
                      className="rounded-xl border px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      value={newSubMax}
                      onChange={(e) => setNewSubMax(e.target.value)}
                      placeholder="السلم (20 أو 10)"
                      className="rounded-xl border px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={newSubCoeff}
                      onChange={(e) => setNewSubCoeff(e.target.value)}
                      placeholder="المعامل"
                      className="rounded-xl border px-3 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    حفظ المادة
                  </button>
                </form>
              )}
            </div>
          )}

          {canManage && (
            <form
              onSubmit={handleCreateCycle}
              className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                إنشاء دورة تجريبيات جديدة
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={newCycleLevelId}
                  onChange={(e) => setNewCycleLevelId(Number(e.target.value))}
                  className="rounded-xl border px-3 py-2 text-xs font-bold"
                >
                  {levelsConfig.map((lv: any) => (
                    <option key={lv.level_id} value={lv.level_id}>
                      {lv.level_name} (مخطط: {lv.planned_cycles_count} دورات)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newCycleNumber}
                  onChange={(e) => setNewCycleNumber(Number(e.target.value))}
                  placeholder="رقم الدورة"
                  className="rounded-xl border px-3 py-2 text-xs font-bold"
                />
                <input
                  type="text"
                  value={newCycleName}
                  onChange={(e) => setNewCycleName(e.target.value)}
                  placeholder="اسم الدورة (مثال: التجريبي الأول)"
                  className="rounded-xl border px-3 py-2 text-xs font-bold"
                />
                <select
                  value={newCycleRefPeriod}
                  onChange={(e) => setNewCycleRefPeriod(e.target.value)}
                  className="rounded-xl border px-3 py-2 text-xs font-bold"
                >
                  <option value="term_1">الثلاثي الأول</option>
                  <option value="term_2">الثلاثي الثاني</option>
                  <option value="term_3">الثلاثي الثالث</option>
                  <option value="annual">المعدل السنوي</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                إنشاء الدورة
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
