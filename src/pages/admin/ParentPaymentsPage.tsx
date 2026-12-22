import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  History,
  RefreshCw,
  Search,
  ShieldAlert,
  Wallet,
  X,
  Ban,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import parentPaymentsService, {
  type ParentPaymentListItem,
  type ParentPaymentRecord,
  type PaymentMethod,
} from '@/services/parentPaymentsService';

const STATUS_META: Record<string, { label: string; cls: string }> = {
  legacy_unverified: { label: 'سابق — غير موثّق', cls: 'bg-amber-100 text-amber-900 border-amber-400' },
  legacy_verified: { label: 'خالص (سابق موثّق)', cls: 'bg-emerald-100 text-emerald-900 border-emerald-400' },
  activated: { label: 'مفعّل / خالص', cls: 'bg-blue-100 text-blue-900 border-blue-400' },
  trial: { label: 'تجربة مفتوحة', cls: 'bg-purple-100 text-purple-900 border-purple-400' },
  pending: { label: 'مغلق (يتطلب كود)', cls: 'bg-rose-100 text-rose-900 border-rose-400' },
};

const METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'نقداً',
  transfer: 'تحويل بنكي',
  other: 'أخرى',
};

function makeIdempotencyKey(parentId: number): string {
  const rand = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `ppay-${parentId}-${rand}`;
}

export default function ParentPaymentsPage() {
  // ALL React hooks declared unconditionally before any permission check (PR #9 rule)
  const { hasPermission, isViewOnly, isPrimaryAdmin } = useAuthStore();

  const canView =
    isPrimaryAdmin() ||
    hasPermission('manage_parent_codes') ||
    hasPermission('view_financial_summary');
  const canWrite =
    !isViewOnly() &&
    (isPrimaryAdmin() || hasPermission('manage_parent_codes'));

  const [items, setItems] = useState<ParentPaymentListItem[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Payment modal state
  const [selectedParent, setSelectedParent] = useState<ParentPaymentListItem | null>(null);
  const [amount, setAmount] = useState('');
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [receiptRef, setReceiptRef] = useState('');
  const [note, setNote] = useState('');
  const [idemKey, setIdemKey] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // History + Void modal state
  const [historyParent, setHistoryParent] = useState<ParentPaymentListItem | null>(null);
  const [historyRows, setHistoryRows] = useState<ParentPaymentRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [voidTarget, setVoidTarget] = useState<ParentPaymentRecord | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voiding, setVoiding] = useState(false);

  const loadParents = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError('');
    try {
      const res = await parentPaymentsService.listParents({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        page,
        per_page: 25,
      });
      setItems(res.data || []);
      setSummary(res.summary || {});
      setLastPage(res.last_page || 1);
      setTotal(res.total || 0);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'تعذر تحميل قائمة الأولياء.');
    } finally {
      setLoading(false);
    }
  }, [canView, page, search, statusFilter]);

  useEffect(() => {
    void loadParents();
  }, [loadParents]);

  const summaryCards = useMemo(
    () => [
      { key: 'legacy_unverified', label: 'سابق غير موثّق', count: summary.legacy_unverified || 0 },
      { key: 'legacy_verified', label: 'خالص (سابق موثّق)', count: summary.legacy_verified || 0 },
      { key: 'activated', label: 'مفعّل / خالص', count: summary.activated || 0 },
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

  const openPaymentModal = (parent: ParentPaymentListItem) => {
    setSelectedParent(parent);
    setAmount('');
    setPaidAt(new Date().toISOString().slice(0, 10));
    setMethod('cash');
    setReceiptRef('');
    setNote('');
    setIdemKey(makeIdempotencyKey(parent.id));
    setConfirmOpen(false);
    setError('');
  };

  const handleConfirmSave = async () => {
    if (!selectedParent || submitting) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من 0.');
      setConfirmOpen(false);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await parentPaymentsService.createPayment({
        parent_user_id: selectedParent.id,
        amount: numericAmount,
        currency: 'TND',
        paid_at: paidAt ? `${paidAt}T12:00:00Z` : undefined,
        method,
        receipt_ref: receiptRef.trim() || undefined,
        note: note.trim() || undefined,
        idempotency_key: idemKey,
      });

      setSuccess(res?.message || 'تم تسجيل الدفعة وتعليم الولي كخالص بنجاح.');
      setConfirmOpen(false);
      setSelectedParent(null);
      await loadParents();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'فشل تسجيل الدفعة.');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openHistoryModal = async (parent: ParentPaymentListItem) => {
    setHistoryParent(parent);
    setHistoryLoading(true);
    setHistoryRows([]);
    setVoidTarget(null);
    setVoidReason('');
    try {
      const res = await parentPaymentsService.getHistory(parent.id);
      setHistoryRows(res.payments || []);
    } catch {
      setError('تعذر جلب سجل دفعات الولي.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleVoidSubmit = async () => {
    if (!voidTarget || !historyParent || voiding) return;
    if (voidReason.trim().length < 3) {
      setError('يرجى إدخال سبب الإلغاء (3 أحرف على الأقل).');
      return;
    }

    setVoiding(true);
    setError('');
    try {
      await parentPaymentsService.voidPayment(voidTarget.id, voidReason.trim());
      setSuccess('تم إلغاء الدفعة بنجاح مع الاحتفاظ بالسجل.');
      setVoidTarget(null);
      setVoidReason('');
      const refreshed = await parentPaymentsService.getHistory(historyParent.id);
      setHistoryRows(refreshed.payments || []);
      await loadParents();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'تعذر إلغاء الدفعة.');
    } finally {
      setVoiding(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['user_id', 'الاسم', 'الهاتف', 'الحالة', 'عدد الدفعات الصالحة', 'المجموع (TND)', 'آخر دفعة', 'رقم الإيصال'];
    const rows = items.map((p) => [
      String(p.id),
      p.name,
      p.phone || '',
      STATUS_META[p.activation_status]?.label || p.activation_status,
      String(p.valid_payments_count),
      String(p.total_paid),
      p.latest_payment ? p.latest_payment.paid_at.slice(0, 10) : '',
      p.latest_payment?.receipt_ref || '',
    ]);
    const csvContent =
      '\uFEFF' +
      [header, ...rows]
        .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
        .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parent-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-6 h-6 text-emerald-600" />
            <span>الدفعات والتفعيل</span>
          </h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            توثيق دفعات الأولياء، تعليم الحساب «خالص»، ومتابعة حالات التفعيل (الإدارة فقط)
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

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {summaryCards.map((c) => (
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

      {/* Search & Filter */}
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
          <option value="">كل الحالات ({total})</option>
          <option value="legacy_unverified">سابق — غير موثّق</option>
          <option value="legacy_verified">خالص (سابق موثّق)</option>
          <option value="activated">مفعّل / خالص</option>
          <option value="trial">تجربة مفتوحة</option>
          <option value="pending">مغلق (يتطلب كود)</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <table className="w-full text-right text-xs">
          <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
            <tr>
              <th className="p-3 font-black">الولي</th>
              <th className="p-3 font-black">الهاتف</th>
              <th className="p-3 font-black">الحالة</th>
              <th className="p-3 font-black">آخر دفعة</th>
              <th className="p-3 font-black">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-slate-400 font-bold">
                  {loading ? 'جاري التحميل...' : 'لا توجد نتائج مطابقة.'}
                </td>
              </tr>
            ) : (
              items.map((p) => {
                const meta = STATUS_META[p.activation_status] || {
                  label: p.activation_status,
                  cls: 'bg-slate-100 text-slate-800 border-slate-300',
                };
                return (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                    <td className="p-3 font-bold text-slate-900 dark:text-white">
                      <div>{p.name}</div>
                      <div className="text-[10px] text-slate-400">#{p.id}</div>
                    </td>
                    <td className="p-3 font-mono font-bold" dir="ltr">
                      {p.phone || '—'}
                    </td>
                    <td className="p-3">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-black ${meta.cls}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] font-semibold">
                      {p.latest_payment ? (
                        <div>
                          <div className="font-black text-emerald-700 dark:text-emerald-300">
                            {p.latest_payment.amount} {p.latest_payment.currency} ({METHOD_LABELS[p.latest_payment.method]})
                          </div>
                          <div className="text-slate-400">
                            {p.latest_payment.paid_at.slice(0, 10)}
                            {p.latest_payment.receipt_ref ? ` — إيصال: ${p.latest_payment.receipt_ref}` : ''}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">لا توجد دفعات</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(p)}
                            className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer"
                          >
                            تعليم كخالص
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void openHistoryModal(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-slate-300 dark:border-slate-600 text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>السجل ({p.valid_payments_count})</span>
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

      {/* Pagination */}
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

      {/* Modal: Record Payment */}
      {selectedParent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-black rounded-3xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                تسجيل دفعة — {selectedParent.name}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedParent(null)}
                className="p-1 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!confirmOpen ? (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">المبلغ (TND) *</label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="مثال: 150.000"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono"
                    dir="ltr"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold mb-1">تاريخ الدفع *</label>
                    <input
                      type="date"
                      value={paidAt}
                      onChange={(e) => setPaidAt(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">الطريقة *</label>
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                      className="w-full p-2.5 rounded-xl border border-slate-300"
                    >
                      <option value="cash">نقداً</option>
                      <option value="transfer">تحويل بنكي</option>
                      <option value="other">أخرى</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">رقم الإيصال في الكراس</label>
                  <input
                    type="text"
                    value={receiptRef}
                    onChange={(e) => setReceiptRef(e.target.value)}
                    placeholder="مثال: K-2026-041"
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">ملاحظة</label>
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
                    disabled={!amount || Number(amount) <= 0}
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
                  <p>تأكيد تسجيل الدفعة وتعليم الولي «خالص»:</p>
                  <p>• الولي: {selectedParent.name} ({selectedParent.phone || '—'})</p>
                  <p>• المبلغ: {amount} TND ({METHOD_LABELS[method]})</p>
                  <p>• التاريخ: {paidAt}</p>
                  {receiptRef && <p>• رقم الإيصال: {receiptRef}</p>}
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
                    onClick={() => void handleConfirmSave()}
                    className="px-4 py-2 rounded-full bg-black text-white font-black disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'جاري الحفظ...' : 'تأكيد الحفظ النهائي'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: History & Soft Void */}
      {historyParent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-black rounded-3xl max-w-lg w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                سجل دفعات — {historyParent.name}
              </h2>
              <button
                type="button"
                onClick={() => setHistoryParent(null)}
                className="p-1 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {historyLoading ? (
              <p className="text-xs text-center text-slate-400 py-6 font-bold">جاري التحميل...</p>
            ) : historyRows.length === 0 ? (
              <p className="text-xs text-center text-slate-400 py-6 font-bold">لا توجد دفعات مسجلة.</p>
            ) : (
              <div className="space-y-2.5">
                {historyRows.map((pay) => (
                  <div
                    key={pay.id}
                    className={`p-3 rounded-2xl border text-xs ${
                      pay.voided_at ? 'bg-slate-50 border-slate-200 opacity-75' : 'bg-white border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black">
                        {pay.amount} {pay.currency} — {METHOD_LABELS[pay.method] || pay.method}
                      </span>
                      <span className="text-[11px] text-slate-500">{pay.paid_at.slice(0, 10)}</span>
                    </div>
                    {pay.receipt_ref && <p className="text-[11px] text-slate-600 mt-1">إيصال: {pay.receipt_ref}</p>}
                    {pay.note && <p className="text-[11px] text-slate-600 mt-0.5">ملاحظة: {pay.note}</p>}
                    {pay.voided_at ? (
                      <p className="text-[11px] text-rose-700 font-bold mt-1">
                        ملغاة ({pay.voided_at.slice(0, 10)}) — السبب: {pay.void_reason}
                      </p>
                    ) : canWrite ? (
                      <div className="mt-2">
                        {voidTarget?.id === pay.id ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={voidReason}
                              onChange={(e) => setVoidReason(e.target.value)}
                              placeholder="سبب الإلغاء الإلزامي..."
                              className="w-full p-2 rounded-xl border border-rose-300 text-xs"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={voiding}
                                onClick={() => void handleVoidSubmit()}
                                className="px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                              >
                                {voiding ? 'جاري الإلغاء...' : 'تأكيد الإلغاء'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setVoidTarget(null);
                                  setVoidReason('');
                                }}
                                className="px-3 py-1 rounded-full border border-slate-300 text-[11px] font-bold cursor-pointer"
                              >
                                تراجع
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setVoidTarget(pay);
                              setVoidReason('');
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-rose-600 font-bold hover:underline cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>إلغاء الدفعة (ناعم)</span>
                          </button>
                        )}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
