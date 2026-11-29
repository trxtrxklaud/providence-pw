export interface Installment {
  id: number;
  month: string;
  amount: number;
  due_date: string;
  status: 'paid' | 'partial' | 'unpaid';
  paid_amount: number;
  paid_date: string | null;
}

export interface Receipt {
  id: number;
  number: string;
  date: string;
  amount: number;
  method: 'cash' | 'card' | 'transfer' | string;
}

interface Props {
  totalDue?: number;
  totalPaid?: number;
  discount?: number;
  installments?: Installment[];
  receipts?: Receipt[];
}

const formatTND = (amount: number) => `${Number(amount || 0).toFixed(3)} د.ت`;

export default function PaymentSchedule({
  installments = [],
}: Props) {
  const paidMonths = installments
    .filter((i) => i.status === 'paid')
    .map((i) => i.month);

  const overdueItems = installments.filter(
    (i) => i.status !== 'paid' && new Date(i.due_date) < new Date()
  );
  const overdueMonth = overdueItems.length > 0 ? overdueItems[0].month : null;
  const overdueAmount = overdueItems.reduce(
    (sum, i) => sum + Math.max(0, (i.amount || 0) - (i.paid_amount || 0)),
    0
  );

  const paidMonthsLabel = paidMonths.length > 0 ? paidMonths.join('، ') : null;

  if (installments.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-xs border border-gray-100 p-6 text-center text-gray-400 text-xs" dir="rtl">
        لا توجد بيانات دفعات بعد
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-100 p-4 space-y-3" dir="rtl">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500">الشهر المدفوع</span>
        <span className="text-sm font-black text-emerald-600">{paidMonthsLabel ?? '—'}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500">الشهر المتأخر</span>
        <span className="text-sm font-black text-red-600">{overdueMonth ?? '—'}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500">المتأخرات</span>
        <span className="text-sm font-black text-red-600">{overdueAmount > 0 ? formatTND(overdueAmount) : '—'}</span>
      </div>
    </div>
  );
}
