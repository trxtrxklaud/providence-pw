import { useCallback, useEffect, useState } from 'react';
import { Phone, MessageCircle, Printer, Filter, AlertCircle, FileSpreadsheet } from 'lucide-react';
import adminService, {
  type UnpaidOptions,
  type UnpaidReport,
  type UnpaidRow,
} from '@/services/adminService';
import { SkeletonList } from '@/components/Skeleton';
import EmptyState from '@/components/EmptyState';

const formatTND = (n: number | string | null | undefined) =>
  `${Number(n ?? 0).toFixed(3)} د.ت`;

/** أرقام تونسية → صيغة دولية لـ wa.me (216 + 8 أرقام). */
const toIntlTN = (phone: string | null | undefined): string => {
  const d = (phone ?? '').replace(/\D/g, '');
  if (d.startsWith('216')) return d;
  if (d.length === 8) return `216${d}`;
  return d;
};

/** أزرار الاتصال والواتساب — رقم الولي + رقمي الأب والأم إن وُجدا ومختلفين. */
function ContactButtons({ row }: { row: UnpaidRow }) {
  const nums: { label: string; display: string; intl: string }[] = [];
  const seen = new Set<string>();
  const push = (label: string, raw: string | null) => {
    const intl = toIntlTN(raw);
    if (!intl || seen.has(intl)) return;
    seen.add(intl);
    nums.push({ label, display: (raw ?? '').trim(), intl });
  };
  push('الولي', row.phone);
  push('الأب', row.father_phone);
  push('الأم', row.mother_phone);

  if (nums.length === 0) {
    return <div className="text-xs text-stone-600 dark:text-stone-300 mt-1 font-medium">لا يوجد هاتف مسجل</div>;
  }

  return (
    <div className="flex flex-col gap-1.5 mt-1.5 print:hidden">
      {nums.map((n) => (
        <div key={n.intl} className="flex flex-wrap items-center gap-1.5" dir="ltr">
          <a
            href={`tel:${n.intl}`}
            aria-label={`اتصال بـ${n.label} ${n.display}`}
            className="flex items-center gap-1 bg-stone-900 dark:bg-slate-800 hover:bg-stone-800 dark:hover:bg-slate-700 text-white dark:text-amber-300 border border-stone-800 dark:border-amber-400/40 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all shadow-xs"
          >
            <Phone className="w-3 h-3 text-amber-300 shrink-0" strokeWidth={2.5} />
            <span dir="ltr">{n.display}</span>
          </a>
          <a
            href={`https://wa.me/${n.intl}?text=${encodeURIComponent(
              `السلام عليكم، تذكير بخلاص القسط المستحق (${formatTND(row.net_due)}) للتلميذ ${row.student_name}. شكراً — مركّب العناية الخاصّ`,
            )}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`واتساب ${n.label}`}
            title={`واتساب ${n.label}`}
            className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-700 dark:border-emerald-500/50 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all shadow-xs"
          >
            <MessageCircle className="w-3 h-3 shrink-0" strokeWidth={2.5} />
            واتساب
          </a>
        </div>
      ))}
      <span className="text-[10px] text-stone-600 dark:text-stone-300 font-semibold">
        {nums.map((n) => n.label).join(' · ')}
      </span>
    </div>
  );
}

/**
 * صفحة المتخلد بالذمة — قراءة-فقط.
 * الباكند يتطلب 3 بارامترات إجبارية: academic_year_id + month (YYYY-MM) + section_id
 * ويرجع {rows, summary, section, month, academic_year} — وليس مصفوفة مباشرة.
 */
export default function UnpaidPage() {
  const [options, setOptions] = useState<UnpaidOptions | null>(null);
  const [yearId, setYearId] = useState<number | ''>('');
  const [month, setMonth] = useState('');
  const [sectionId, setSectionId] = useState<number | ''>('');
  const [report, setReport] = useState<UnpaidReport | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReportParams = useCallback(
    async (yId: number, mVal: string, sId: number) => {
      setLoadingReport(true);
      setError(null);
      try {
        const data = await adminService.getUnpaidReport({
          academic_year_id: yId,
          month: mVal,
          section_id: sId,
        });
        setReport(data);
      } catch (err: unknown) {
        const e = err as {
          response?: { status?: number; data?: { message?: string; errors?: Record<string, string[]> } };
        };
        const firstValidationError = e?.response?.data?.errors
          ? Object.values(e.response.data.errors)[0]?.[0]
          : undefined;
        setReport(null);
        setError(
          firstValidationError ??
            e?.response?.data?.message ??
            (e?.response?.status === 403
              ? 'حسابك لا يملك صلاحية view_reports'
              : 'فشل تحميل تقرير المتخلد'),
        );
      } finally {
        setLoadingReport(false);
      }
    },
    [],
  );

  const loadOptions = useCallback(
    async (academic_year_id?: number) => {
      setLoadingOptions(true);
      setError(null);
      try {
        const data = await adminService.getUnpaidOptions(academic_year_id);
        setOptions(data);

        const resolvedYear = academic_year_id ?? data.selected_year_id ?? data.years[0]?.id;
        const nowYm = new Date().toISOString().slice(0, 7);
        const resolvedMonth =
          data.months.find((m) => m.value === nowYm)?.value ?? data.months[0]?.value ?? '';
        const defaultSection =
          data.sections.find((s) => s.students_count > 0) ?? data.sections[0];
        const resolvedSection = defaultSection?.id;

        setYearId(resolvedYear ?? '');
        setMonth(resolvedMonth);
        setSectionId(resolvedSection ?? '');

        if (
          typeof resolvedYear === 'number' &&
          resolvedMonth !== '' &&
          typeof resolvedSection === 'number'
        ) {
          await loadReportParams(resolvedYear, resolvedMonth, resolvedSection);
        }
      } catch (err: unknown) {
        const e = err as { response?: { status?: number } };
        setError(
          e?.response?.status === 403
            ? 'حسابك لا يملك صلاحية view_reports لعرض تقارير المتخلد'
            : 'فشل تحميل خيارات التقرير',
        );
      } finally {
        setLoadingOptions(false);
      }
    },
    [loadReportParams],
  );

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  // عند تبديل السنة نعيد تحميل أشهرها وأقسامها
  const handleYearChange = (id: number | '') => {
    setYearId(id);
    setMonth('');
    setReport(null);
    if (id !== '') void loadOptions(Number(id));
  };

  const canSearch = yearId !== '' && month !== '' && sectionId !== '';

  const fetchReport = async () => {
    if (!canSearch) return;
    await loadReportParams(Number(yearId), month, Number(sectionId));
  };

  const handlePrint = () => {
    window.print();
  };

  if (loadingOptions) return <SkeletonList count={5} />;

  if (!options && error) {
    return (
      <EmptyState
        icon="❌"
        title="حدث خطأ"
        message={error}
        action={
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-amber-600 text-white rounded-2xl font-bold cursor-pointer"
          >
            إعادة المحاولة
          </button>
        }
      />
    );
  }

  const totalNet = report?.rows.reduce((s, r) => s + Number(r.net_due ?? 0), 0) ?? 0;

  return (
    <div className="space-y-5 p-4 max-w-5xl mx-auto print:p-0 print:m-0 print:max-w-none" dir="rtl">
      {/* ── ترويسة الطباعة الرسمية ── */}
      <div className="hidden print:block mb-4 pb-2.5 border-b-2 border-stone-800 text-stone-900" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="text-right">
            <div className="font-bold text-[11px] text-stone-800">الجمهورية التونسية — وزارة التربية</div>
            <div className="font-black text-sm text-stone-900">مركّب العناية الخاصّ — سيدي بوزيد</div>
            <div className="text-[10px] text-stone-600">المرحلة الابتدائية</div>
          </div>
          <div className="text-center">
            <h1 className="text-base font-black text-stone-900">كشف المتخلد بالذمة (غير الخالصين)</h1>
            <p className="text-[11px] font-bold text-stone-700 mt-0.5">
              {report?.section.label} — شهر: {report?.month.label} ({report?.academic_year.name})
            </p>
          </div>
          <div className="text-left text-[10px] text-stone-600">
            <div>تاريخ الاستخراج: {new Date().toLocaleDateString('ar-TN')}</div>
            <div className="font-bold text-stone-800">وثيقة إدارية رسمية</div>
          </div>
        </div>
      </div>

      {/* ── ترويسة الصفحة على الشاشة ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900/95 p-4 sm:p-5 rounded-3xl border border-stone-200/90 dark:border-slate-700/90 shadow-sm print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 border border-amber-500/30">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-stone-900 dark:text-stone-50">
              المتخلد بالذمة (غير الخالصين)
            </h1>
            <p className="text-xs text-stone-600 dark:text-stone-300 font-medium">
              كشف شهري دقيق للتلاميذ غير المسددين لمعاليم الدراسة مع أرقام التواصل الفوري
            </p>
          </div>
        </div>

        {report && (
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-extrabold rounded-2xl shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400 dark:text-stone-950" />
            <span>طباعة الكشف A4</span>
          </button>
        )}
      </div>

      {/* ── بطاقة الفلترة والاختيار ── */}
      <div className="bg-white dark:bg-slate-900/95 p-4 sm:p-5 rounded-3xl border border-stone-200/90 dark:border-slate-700/90 shadow-sm space-y-3 print:hidden">
        <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-bold text-xs">
          <Filter className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>تحديد نطاق التقرير (الثلاثة إجبارية):</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-200 mb-1">
              السنة الدراسية:
            </label>
            <select
              className="w-full bg-white dark:bg-slate-800 border border-stone-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-2xs"
              value={yearId}
              onChange={(e) => handleYearChange(e.target.value === '' ? '' : Number(e.target.value))}
            >
              <option value="">-- اختر السنة --</option>
              {options?.years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-200 mb-1">
              الشهر المستهدف:
            </label>
            <select
              className="w-full bg-white dark:bg-slate-800 border border-stone-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-2xs"
              value={month}
              onChange={(e) => {
                const nextMonth = e.target.value;
                setMonth(nextMonth);
                if (yearId !== '' && nextMonth !== '' && sectionId !== '') {
                  void loadReportParams(Number(yearId), nextMonth, Number(sectionId));
                }
              }}
            >
              <option value="">-- اختر الشهر --</option>
              {options?.months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-200 mb-1">
              القسم المدرسي:
            </label>
            <select
              className="w-full bg-white dark:bg-slate-800 border border-stone-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-2xs"
              value={sectionId}
              onChange={(e) => {
                const nextSec = e.target.value === '' ? '' : Number(e.target.value);
                setSectionId(nextSec);
                if (yearId !== '' && month !== '' && nextSec !== '') {
                  void loadReportParams(Number(yearId), month, Number(nextSec));
                }
              }}
            >
              <option value="">-- اختر القسم --</option>
              {options?.sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.students_count} تلميذ)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={fetchReport}
              disabled={!canSearch || loadingReport}
              className="w-full py-2 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black shadow-xs disabled:opacity-40 transition-colors cursor-pointer h-[38px] flex items-center justify-center gap-1.5"
            >
              {loadingReport ? 'جارٍ جلب البيانات…' : 'عرض كشف الديون'}
            </button>
          </div>
        </div>

        {!canSearch && (
          <p className="text-[11px] text-stone-600 dark:text-stone-300 font-medium pt-1">
            * يرجى اختيار السنة والشهر والقسم لعرض قائمة الديون والمتخلدات الخاصة بالقسم.
          </p>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-700/70 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2 print:hidden">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── محتوى الكشف والإحصاءات ── */}
      {report && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 print:grid-cols-4 print:gap-2">
            <div className="bg-white dark:bg-slate-900/95 p-4 rounded-2xl border border-stone-200/90 dark:border-slate-700/90 text-center shadow-sm print:border-black print:p-2">
              <div className="text-2xl font-black text-stone-900 dark:text-stone-50 font-mono">
                {report.summary.total_students_count}
              </div>
              <div className="text-xs font-bold text-stone-600 dark:text-stone-300 mt-0.5">إجمالي القسم</div>
            </div>

            <div className="bg-amber-500/15 dark:bg-amber-500/20 p-4 rounded-2xl border border-amber-500/40 text-center shadow-sm print:border-black print:p-2">
              <div className="text-2xl font-black text-amber-900 dark:text-amber-300 font-mono">
                {report.summary.unpaid_students_count}
              </div>
              <div className="text-xs font-bold text-amber-800 dark:text-amber-200 mt-0.5">غير خالص</div>
            </div>

            <div className="bg-emerald-500/15 dark:bg-emerald-500/20 p-4 rounded-2xl border border-emerald-500/40 text-center shadow-sm print:border-black print:p-2">
              <div className="text-2xl font-black text-emerald-900 dark:text-emerald-300 font-mono">
                {report.summary.waived_students_count}
              </div>
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-200 mt-0.5">معفى</div>
            </div>

            <div className="bg-rose-500/15 dark:bg-rose-500/20 p-4 rounded-2xl border border-rose-500/40 text-center shadow-sm print:border-black print:p-2">
              <div className="text-lg sm:text-2xl font-black text-rose-700 dark:text-rose-300 font-mono" dir="ltr">
                {formatTND(totalNet)}
              </div>
              <div className="text-xs font-bold text-rose-800 dark:text-rose-200 mt-0.5">مجموع الصافي المستحق</div>
            </div>
          </div>

          <div className="bg-stone-100 dark:bg-slate-800/90 px-4 py-2.5 rounded-xl text-xs font-bold text-stone-800 dark:text-stone-200 text-center border border-stone-200/90 dark:border-slate-700 print:bg-white print:border-none print:py-0">
            {report.section.label} — شهر: {report.month.label} ({report.academic_year.name})
          </div>

          {/* ── بطاقات غير الخالصين على شاشات الهاتف (دون تمرير أفقي) ── */}
          <div className="sm:hidden print:hidden space-y-3">
            {report.rows.length === 0 ? (
              <div className="bg-white dark:bg-slate-900/95 rounded-2xl border border-stone-200/90 dark:border-slate-700/90 p-6 text-center text-stone-600 dark:text-stone-300 font-bold text-sm shadow-xs">
                لا يوجد متخلد — كافة تلاميذ هذا القسم مسددون أو معفيون لهذا الشهر ✅
              </div>
            ) : (
              report.rows.map((r) => (
                <div
                  key={r.enrollment_id}
                  className="bg-white dark:bg-slate-900/95 rounded-2xl border border-stone-200/90 dark:border-slate-700/90 p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold text-stone-900 dark:text-stone-50 text-sm">
                        {r.student_name}
                      </div>
                      {r.student_code && (
                        <div className="text-[11px] font-mono text-stone-600 dark:text-stone-300 mt-0.5" dir="ltr">
                          {r.student_code}
                        </div>
                      )}
                    </div>

                    <div className="text-left shrink-0">
                      <div className="font-black text-rose-700 dark:text-rose-300 text-sm font-mono" dir="ltr">
                        {formatTND(r.net_due)}
                      </div>
                      <span
                        className={`inline-block mt-1 text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${
                          r.status === 'waived'
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-400/40'
                            : r.status === 'discounted'
                              ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-400/40'
                              : 'bg-rose-100 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-400/40'
                        }`}
                      >
                        {r.status_label}
                      </span>
                      {r.discount_amount > 0 && (
                        <div className="text-[10px] text-stone-600 dark:text-stone-300 mt-1 font-medium font-mono">
                          تخفيض: {formatTND(r.discount_amount)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-stone-100 dark:border-slate-800">
                    <div className="text-xs font-bold text-stone-800 dark:text-stone-200">
                      <span className="text-stone-500 dark:text-stone-400 font-medium">الولي: </span>
                      {r.guardian_name || '—'}
                    </div>
                    <ContactButtons row={r} />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ── جدول الكشف للشاشات المتوسطة والكبيرة والطباعة ── */}
          <div className="hidden sm:block print:block bg-white dark:bg-slate-900/95 rounded-3xl border border-stone-200/90 dark:border-slate-700/90 shadow-sm overflow-x-auto print:border-black print:rounded-none">
            <table className="w-full min-w-[640px] text-right">
              <thead className="bg-stone-900 dark:bg-slate-800 text-white border-b border-stone-900 dark:border-slate-700 print:bg-stone-200 print:text-black">
                <tr>
                  <th className="p-3.5 text-xs font-bold">التلميذ</th>
                  <th className="p-3.5 text-xs font-bold">الولي / الهاتف</th>
                  <th className="p-3.5 text-xs font-bold">الحالة</th>
                  <th className="p-3.5 text-left text-xs font-bold">الصافي المستحق</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800 text-xs">
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-stone-600 dark:text-stone-300 font-bold text-sm">
                      لا يوجد متخلد — كافة تلاميذ هذا القسم مسددون أو معفيون لهذا الشهر ✅
                    </td>
                  </tr>
                ) : (
                  report.rows.map((r) => (
                    <tr key={r.enrollment_id} className="hover:bg-stone-50/80 dark:hover:bg-slate-800/60 transition-colors">
                      <td className="p-3.5">
                        <div className="font-bold text-stone-900 dark:text-stone-50 text-sm">{r.student_name}</div>
                        {r.student_code && (
                          <div className="text-[11px] font-mono text-stone-600 dark:text-stone-300 mt-0.5" dir="ltr">
                            {r.student_code}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold text-stone-800 dark:text-stone-200">{r.guardian_name || '—'}</div>
                        <ContactButtons row={r} />
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-block text-[11px] px-2.5 py-1 rounded-full font-bold border ${
                            r.status === 'waived'
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-400/40'
                              : r.status === 'discounted'
                                ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-400/40'
                                : 'bg-rose-100 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-400/40'
                          }`}
                        >
                          {r.status_label}
                        </span>
                        {r.discount_amount > 0 && (
                          <div className="text-[11px] text-stone-600 dark:text-stone-300 mt-1 font-medium font-mono">
                            تخفيض: {formatTND(r.discount_amount)}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-left">
                        <span className="font-black text-rose-700 dark:text-rose-300 text-sm font-mono" dir="ltr">
                          {formatTND(r.net_due)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
