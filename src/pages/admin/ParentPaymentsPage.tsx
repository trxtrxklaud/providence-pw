import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  History,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import parentPaymentsService, {
  type ErpFinancialState,
  type ErpPaymentSummary,
  type ParentVerificationListItem,
  type VerificationAuditItem,
} from '@/services/parentPaymentsService';

const STATUS_META: Record<string, { label: string; cls: string }> = {
  legacy_unverified: { label: 'سابق — غير موثّق', cls: 'bg-amber-100 text-amber-900 border-amber-400' },
  legacy_verified: { label: 'موثّق (سابق)', cls: 'bg-emerald-100 text-emerald-900 border-emerald-400' },
  activated: { label: 'مفعّل / موثّق', cls: 'bg-blue-100 text-blue-900 border-blue-400' },
  trial: { label: 'تجربة مفتوحة', cls: 'bg-purple-100 text-purple-900 border-purple-400' },
  pending: { label: 'مغلق (يتطلب كود)', cls: 'bg-rose-100 text-rose-900 border-rose-400' },
  unset: { label: 'بدون حالة (NULL)', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
};

const FINANCIAL_META: Record<ErpFinancialState, { label: string; cls: string }> = {
  no_payment: { label: 'لا دفعة', cls: 'bg-rose-50 text-rose-800 border-rose-300' },
  arrears: { label: 'متأخرات', cls: 'bg-amber-50 text-amber-900 border-amber-300' },
  cleared: { label: 'خالص كلياً', cls: 'bg-emerald-50 text-emerald-900 border-emerald-300' },
};

function makeIdempotencyKey(parentId: number): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `pverify-${parentId}-${rand}`;
}

export default function ParentPaymentsPage() {
  // جميع الـ hooks قبل أي شرط صلاحية (قاعدة PR #9)
  const { hasPermission, isViewOnly, isPrimaryAdmin } = useAuthStore();

  const canView =
    isPrimaryAdmin() ||
    hasPermission('manage_parent_codes') ||
    hasPermission('view_financial_summary');
  const canWrite =
    !isViewOnly() &&
    (isPrimaryAdmin() || hasPermission('manage_parent_codes'));

  const [items, setItems] = useState<ParentVerificationListItem[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [financialSummary, setFinancialSummary] = useState({ no_payment: 0, arrears: 0, cleared: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [financialFilter, setFinancialFilter] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Verify modal state (توثيق التفعيل — لا قبض مالي)
  const [selectedParent, setSelectedParent] = useState<ParentVerificationListItem | null>(null);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [linkedPaymentId, setLinkedPaymentId] = useState('');
  const [idemKey, setIdemKey] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // History + Revoke modal state
  const [historyParent, setHistoryParent] = useState<ParentVerificationListItem | null>(null);
  const [erpPayments, setErpPayments] = useState<ErpPaymentSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<VerificationAuditItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
  const [revoking, setRevoking] = useState(false);

  const loadParents = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError('');
    try {
      const res = await parentPaymentsService.listParents({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        financial_filter: financialFilter || undefined,
        page,
        per_page: 25,
      });
      setItems(res.data || []);
      setSummary(res.summary || {});
      setFinancialSummary(res.financial_summary || { no_payment: 0, arrears: 0, cleared: 0 });
      setLastPage(res.last_page || 1);
      setTotal(res.total || 0);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'تعذر تحميل قائمة الأولياء.');
    } finally {
      setLoading(false);
    }
  }, [canView, financialFilter, page, search, statusFilter]);

  useEffect(() => {
    void loadParents();
  }, [loadParents]);

  const statusCards = useMemo(
    () => [
      { key: 'legacy_unverified', label: 'سابق غير موثّق', count: summary.legacy_unverified || 0 },
      { key: 'legacy_verified', label: 'موثّق (سابق)', count: summary.legacy_verified || 0 },
      { key: 'activated', label: 'مفعّل / موثّق', count: summary.activated || 0 },
      { key: 'trial', label: 'تجربة مفتوحة', count: summary.trial || 0 },
      { key: 'pending', label: 'مغلق (كود)', count: summary.pending || 0 },
    ],
    [summary],
  );

  if (!canView) {
    return (
      <div className="max-w-lg mx-auto mt-10 p-6 bg-white rounded-2xl border border-black text-center space-y-2" dir="rtl">
        <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="text-base font-black text-slate-900">صلاحية غير متوفرة</h2>
        <p className="text-xs text-slate-600 font-semibold">
          هذه الصفحة مخصصة لإدارة المدرسة فقط.
        </p>
      </div>
    );
  }

  const openVerifyModal = (parent: ParentVerificationListItem) => {
    setSelectedParent(parent);
    setReason('');
    setNote('');
    setLinkedPaymentId(parent.erp_recent_payments[0] ? String(parent.erp_recent_payments[0].id) : '');
    setIdemKey(makeIdempotencyKey(parent.id));
    setConfirmOpen(false);
    setError('');
  };

  const handleConfirmVerify = async () => {
    if (!selectedParent || submitting) return;
    if (reason.trim().length < 3) {
      setError('يرجى إدخال سبب التوثيق (3 أحرف على الأقل).');
      setConfirmOpen(false);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await parentPaymentsService.verifyActivation({
        parent_user_id: selectedParent.id,
        reason: reason.trim(),
        note: note.trim() || undefined,
        payment_id: linkedPaymentId ? Number(linkedPaymentId) : null,
        idempotency_key: idemKey,
      });

      setSuccess(res?.message || 'تم توثيق تفعيل حساب الولي بنجاح.');
      setConfirmOpen(false);
      setSelectedParent(null);
      await loadParents();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'فشل توثيق التفعيل.');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openHistoryModal = async (parent: ParentVerificationListItem) => {
    setHistoryParent(parent);
    setHistoryLoading(true);
    setErpPayments([]);
    setAuditLogs([]);
    setRevokeOpen(false);
    setRevokeReason('');
    try {
      const res = await parentPaymentsService.getHistory(parent.id);
      setErpPayments(res.erp_payments || []);
      setAuditLogs(res.audit_logs || []);
    } catch {
      setError('تعذر جلب سجل الولي.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleRevokeSubmit = async () => {
    if (!historyParent || revoking) return;
    if (revokeReason.trim().length < 3) {
      setError('يرجى إدخال سبب إلغاء التوثيق (3 أحرف على الأقل).');
      return;
    }

    setRevoking(true);
    setError('');
    try {
      await parentPaymentsService.revokeVerification(historyParent.id, revokeReason.trim());
      setSuccess('تم إلغاء توثيق التفعيل واستعادة الحالة السابقة.');
      setRevokeOpen(false);
      setRevokeReason('');
      const refreshed = await parentPaymentsService.getHistory(historyParent.id);
      setHistoryParent(refreshed.parent);
      setErpPayments(refreshed.erp_payments || []);
      setAuditLogs(refreshed.audit_logs || []);
      await loadParents();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'تعذر إلغاء التوثيق.');
    } finally {
      setRevoking(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'user_id',
      'الاسم',
      'الهاتف',
      'حالة التفعيل',
      'الحالة المالية (ERP)',
      'عدد دفعات ERP',
      'مجموع المدفوع (TND)',
      'إجمالي المتبقي (TND)',
      'أقساط غير خالصة',
      'دفعة ERP مربوطة',
    ];
    const rows = items.map((p) => {
      const stKey = p.activation_status || 'unset';
      return [
        String(p.id),
        p.name,
        p.phone || '',
        STATUS_META[stKey]?.label || stKey,
        FINANCIAL_META[p.erp_financial_state]?.label || p.erp_financial_state,
        String(p.erp_payments_count),
        p.erp_paid_total.toFixed(3),
        p.erp_outstanding_total.toFixed(3),
        String(p.erp_unpaid_fees_count),
        p.payment_verified_payment_id ? `#${p.payment_verified_payment_id}` : '',
      ];
    });
    const csvContent =
      '\uFEFF' +
      [header, ...rows]
        .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
        .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parent-activation-verification-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            <span>توثيق التفعيل وحالة السداد</span>
          </h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            ملخص السداد يُقرأ مباشرةً من نظام المحاسبة (ERP) دون قبض مالي مكرر — هذه الشاشة لتوثيق التفعيل فقط.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-black text-xs font-black text-slate-900 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void loadParents()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black text-white text-xs font-black hover:opacity-90 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {/* بطاقات حالات التفعيل */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {statusCards.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              setStatusFilter((prev) => (prev === c.key ? '' : c.key));
              setPage(1);
            }}
            className={`p-3 rounded-2xl border text-right transition cursor-pointer ${
              statusFilter === c.key
                ? 'bg-black text-white border-black'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="text-[11px] font-bold opacity-80">{c.label}</div>
            <div className="text-xl font-black mt-1">{c.count}</div>
          </button>
        ))}
      </div>

      {/* فلاتر الحالة المالية من ERP (قراءة فقط) */}
      <div className="flex flex-wrap gap-2 items-center">
        {(
          [
            { key: '', label: 'الكل (مالياً)' },
            { key: 'no_payment', label: `لا دفعة (${financialSummary.no_payment})` },
            { key: 'arrears', label: `متأخرات (${financialSummary.arrears})` },
            { key: 'cleared', label: `خالص كلياً (${financialSummary.cleared})` },
          ] as const
        ).map((f) => (
          <button
            key={f.key || 'all'}
            type="button"
            onClick={() => {
              setFinancialFilter(f.key);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black border cursor-pointer transition ${
              financialFilter === f.key
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* البحث والفلتر */}
      <div className="flex flex-wrap gap-2.5 items-center bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="بحث بالاسم أو الهاتف..."
            className="w-full pr-9 pl-3 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
        >
          <option value="">كل حالات التفعيل ({total})</option>
          <option value="legacy_unverified">سابق — غير موثّق</option>
          <option value="legacy_verified">موثّق (سابق)</option>
          <option value="activated">مفعّل / موثّق</option>
          <option value="trial">تجربة مفتوحة</option>
          <option value="pending">مغلق (يتطلب كود)</option>
          <option value="unset">بدون حالة (NULL)</option>
        </select>
      </div>

      {/* الجدول */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <table className="w-full text-right text-xs">
          <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
            <tr>
              <th className="p-3 font-black">الولي</th>
              <th className="p-3 font-black">الهاتف</th>
              <th className="p-3 font-black">حالة التفعيل</th>
              <th className="p-3 font-black">دفعات ERP (قراءة فقط)</th>
              <th className="p-3 font-black">المتبقي (ERP)</th>
              <th className="p-3 font-black">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400 font-bold">
                  {loading ? 'جاري التحميل...' : 'لا توجد نتائج مطابقة.'}
                </td>
              </tr>
            ) : (
              items.map((p) => {
                const stKey = p.activation_status || 'unset';
                const meta = STATUS_META[stKey] || STATUS_META.unset;
                const finMeta = FINANCIAL_META[p.erp_financial_state];
                return (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                    <td className="p-3 font-bold text-slate-900 dark:text-white">
                      <div>{p.name}</div>
                      <div className="text-[10px] text-slate-400">#{p.id}</div>
                    </td>
                    <td className="p-3 font-mono font-bold" dir="ltr">
                      {p.phone || '—'}
                    </td>
                    <td className="p-3 space-y-1">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-black ${meta.cls}`}>
                        {meta.label}
                      </span>
                      {p.payment_verified_payment_id && (
                        <div className="text-[10px] text-slate-500 font-semibold">
                          مربوط بدفعة ERP #{p.payment_verified_payment_id}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-[11px] font-semibold">
                      <div className="font-black text-slate-900 dark:text-white">
                        {p.erp_payments_count} دفعة — {p.erp_paid_total.toFixed(3)} TND
                      </div>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full border text-[10px] font-black ${finMeta.cls}`}>
                        {finMeta.label}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] font-semibold">
                      <div className={p.erp_outstanding_total > 0 ? 'font-black text-amber-800 dark:text-amber-300' : 'text-emerald-700 font-bold'}>
                        {p.erp_outstanding_total.toFixed(3)} TND
                      </div>
                      <div className="text-[10px] text-slate-400">
                        أقساط غير خالصة: {p.erp_unpaid_fees_count}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => openVerifyModal(p)}
                            className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer"
                          >
                            توثيق التفعيل
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void openHistoryModal(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-slate-300 dark:border-slate-600 text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>التفاصيل</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ترقيم الصفحات */}
      {lastPage > 1 && (
        <div className="flex items-center justify-center gap-3 text-xs font-bold">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-full border border-slate-300 disabled:opacity-40 cursor-pointer"
          >
            السابق
          </button>
          <span>
            صفحة {page} من {lastPage}
          </span>
          <button
            type="button"
            disabled={page >= lastPage}
            onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
            className="px-3 py-1.5 rounded-full border border-slate-300 disabled:opacity-40 cursor-pointer"
          >
            التالي
          </button>
        </div>
      )}

      {/* نافذة توثيق التفعيل (بلا قبض مالي) */}
      {selectedParent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-black rounded-3xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                توثيق التفعيل — {selectedParent.name}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedParent(null)}
                className="p-1 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold space-y-1">
              <p className="font-black text-slate-800 dark:text-slate-100">ملخص المحاسبة (ERP — قراءة فقط):</p>
              <p>• الدفعات المسجلة: {selectedParent.erp_payments_count} ({selectedParent.erp_paid_total.toFixed(3)} TND)</p>
              <p>• المتبقي الحالي: {selectedParent.erp_outstanding_total.toFixed(3)} TND ({selectedParent.erp_unpaid_fees_count} قسط)</p>
              <p className="text-amber-700 dark:text-amber-300 font-bold">
                ملاحظة: هذا الإجراء يوثّق حالة التفعيل فقط ولا يسجّل أي مبلغ مالي في الخزينة.
              </p>
            </div>

            {!confirmOpen ? (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">سبب التوثيق (إلزامي) *</label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="مثال: التثبت من السداد في نظام ERP"
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                {selectedParent.erp_recent_payments.length > 0 && (
                  <div>
                    <label className="block font-bold mb-1">ربط اختياري بدفعة ERP موجودة</label>
                    <select
                      value={linkedPaymentId}
                      onChange={(e) => setLinkedPaymentId(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300"
                    >
                      <option value="">— بدون ربط بدفعة محددة —</option>
                      {selectedParent.erp_recent_payments.map((ep) => (
                        <option key={ep.id} value={String(ep.id)}>
                          #{ep.id} — {ep.amount.toFixed(3)} TND ({ep.payment_date}) {ep.reference ? `[${ep.reference}]` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block font-bold mb-1">ملاحظة إضافية (اختياري)</label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedParent(null)}
                    className="px-4 py-2 rounded-full border border-slate-300 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    disabled={reason.trim().length < 3}
                    onClick={() => setConfirmOpen(true)}
                    className="px-4 py-2 rounded-full bg-emerald-600 text-white font-black disabled:opacity-40 cursor-pointer"
                  >
                    متابعة للتأكيد
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 font-bold space-y-1">
                  <p>تأكيد توثيق تفعيل الولي (لا يسجّل قبضاً مالياً):</p>
                  <p>• الولي: {selectedParent.name} ({selectedParent.phone || '—'})</p>
                  <p>• السبب: {reason}</p>
                  {linkedPaymentId && <p>• دفعة ERP المربوطة: #{linkedPaymentId}</p>}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmOpen(false)}
                    className="px-4 py-2 rounded-full border border-slate-300 font-bold cursor-pointer"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleConfirmVerify()}
                    className="px-4 py-2 rounded-full bg-black text-white font-black disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'جاري التوثيق...' : 'تأكيد التوثيق النهائي'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* نافذة التفاصيل (دفعات ERP + سجل التوثيق + إلغاء التوثيق) */}
      {historyParent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-black rounded-3xl max-w-lg w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                تفاصيل التفعيل والسداد — {historyParent.name}
              </h2>
              <button
                type="button"
                onClick={() => setHistoryParent(null)}
                className="p-1 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {canWrite && (historyParent.activation_status === 'legacy_verified' || historyParent.payment_verified_at) && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs space-y-2">
                {!revokeOpen ? (
                  <button
                    type="button"
                    onClick={() => setRevokeOpen(true)}
                    className="inline-flex items-center gap-1.5 text-rose-700 font-black hover:underline cursor-pointer"
                  >
                    <Ban className="w-4 h-4" />
                    <span>إلغاء توثيق التفعيل (إعادة الحالة السابقة)</span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      placeholder="سبب إلغاء التوثيق (إلزامي)..."
                      className="w-full p-2 rounded-xl border border-rose-300 bg-white text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={revoking || revokeReason.trim().length < 3}
                        onClick={() => void handleRevokeSubmit()}
                        className="px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-black disabled:opacity-40 cursor-pointer"
                      >
                        {revoking ? 'جاري الإلغاء...' : 'تأكيد إلغاء التوثيق'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRevokeOpen(false);
                          setRevokeReason('');
                        }}
                        className="px-3 py-1 rounded-full border border-slate-300 text-[11px] font-bold cursor-pointer"
                      >
                        تراجع
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {historyLoading ? (
              <p className="text-xs text-center text-slate-400 py-6 font-bold">جاري التحميل...</p>
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <h3 className="font-black text-slate-800 dark:text-slate-100 mb-2">
                    دفعات ERP المسجلة للأبناء (قراءة فقط — {erpPayments.length})
                  </h3>
                  {erpPayments.length === 0 ? (
                    <p className="text-slate-400 font-semibold">لا توجد دفعات في نظام المحاسبة.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {erpPayments.map((ep) => (
                        <div key={ep.id} className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                          <div>
                            <span className="font-black">#{ep.id} — {ep.amount.toFixed(3)} TND</span>
                            {ep.reference && <span className="text-slate-500 mr-2">[{ep.reference}]</span>}
                          </div>
                          <span className="text-[11px] text-slate-500">{ep.payment_date}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="font-black text-slate-800 dark:text-slate-100 mb-2">
                    سجل تدقيق التوثيق ({auditLogs.length})
                  </h3>
                  {auditLogs.length === 0 ? (
                    <p className="text-slate-400 font-semibold">لا توجد عمليات توثيق سابقة.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {auditLogs.map((log) => (
                        <div key={log.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 dark:bg-slate-800">
                          <div className="flex items-center justify-between font-bold">
                            <span>{log.action}</span>
                            <span className="text-[10px] text-slate-500">{log.created_at?.slice(0, 16) || ''}</span>
                          </div>
                          {typeof log.details?.reason === 'string' && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                              السبب: {log.details.reason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
