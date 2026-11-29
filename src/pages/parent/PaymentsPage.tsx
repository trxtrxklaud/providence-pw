import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { parentAPI, type PaymentStatusResponse } from '../../services/parentApi';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  CreditCard,
  PhoneCall,
} from 'lucide-react';

export default function PaymentsPage() {
  const navigate = useNavigate();
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [childrenLoaded, setChildrenLoaded] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadChildren = useCallback(() => {
    setLoading(true);
    setFetchError(null);
    parentAPI
      .getChildren()
      .then((res: any) => {
        const list = Array.isArray(res) ? res : res.data || [];
        setChildren(list);
        if (list.length > 0) {
          setSelectedChildId((prev) => prev ?? list[0].id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load children for payments:', err);
        setFetchError(err?.response?.data?.message || err?.message || 'تعذر تحميل بيانات التلاميذ. تأكد من اتصالك بالإنترنت.');
        setLoading(false);
      })
      .finally(() => setChildrenLoaded(true));
  }, []);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  const loadPaymentStatus = useCallback((childId: number) => {
    setLoading(true);
    setFetchError(null);
    parentAPI
      .getPaymentStatus(childId)
      .then((data) => {
        setPaymentStatus(data);
        setFetchError(null);
      })
      .catch((err) => {
        console.error('Failed to load payment status:', err);
        setFetchError(err?.response?.data?.message || err?.message || 'تعذر تحميل وضعية التسديد في وضع عدم الاتصال.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedChildId) return;
    loadPaymentStatus(selectedChildId);
  }, [selectedChildId, loadPaymentStatus]);

  if (loading && !paymentStatus) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-44 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-44 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-16 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!loading && !paymentStatus) {
    if (fetchError) {
      return (
        <ErrorState
          title="تعذر تحميل وضعية التسديد"
          message={fetchError}
          onRetry={() => (selectedChildId ? loadPaymentStatus(selectedChildId) : loadChildren())}
        />
      );
    }
    if (childrenLoaded && children.length === 0) {
      return (
        <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-xs text-slate-500">
          لا توجد ملفات تلاميذ مرتبطة بهذا الحساب حالياً.
        </div>
      );
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">التسديد 💳</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            متابعة حالة تسديد الأقساط الشهرية
          </p>
        </div>
      </div>

      {/* Children Filter */}
      {children.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {children.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedChildId(c.id)}
              className={`py-2 px-4 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedChildId === c.id
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Status Summary Banner */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-[11px] font-bold text-slate-400 block mb-0.5">
              الحالة العامة للتسديد
            </span>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              {paymentStatus?.summary_text || 'جاري التحقق...'}
            </h3>
          </div>

          <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-bold pt-3 border-t border-slate-100 dark:border-slate-700/60">
          <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>مدفوع</span>
          </span>
          <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>جزئي</span>
          </span>
          <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>غير مدفوع</span>
          </span>
        </div>
      </div>

      {/* Months Grid (Strictly month names only, no numbers, no amounts!) */}
      <div>
        <h4 className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5 px-1">
          الأشهر الدراسية
        </h4>

        <div className="grid grid-cols-2 gap-3">
          {paymentStatus?.months.map((m) => {
            const isPaid = m.status === 'paid';
            const isPartial = m.status === 'partial';

            const cardBg = isPaid
              ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-100'
              : isPartial
              ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/80 text-amber-950 dark:text-amber-100'
              : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/80 text-rose-950 dark:text-rose-100';

            const dotColor = isPaid ? 'bg-emerald-500' : isPartial ? 'bg-amber-500' : 'bg-rose-500';
            const label = isPaid ? 'مدفوع' : isPartial ? 'جزئي' : 'غير مدفوع';

            return (
              <div
                key={m.month_name}
                className={`p-4 rounded-3xl border shadow-xs flex items-center justify-between transition-transform ${cardBg}`}
              >
                <div>
                  <h5 className="font-black text-sm">{m.month_name}</h5>
                  {m.is_due_now && !isPaid && (
                    <span className="text-[10px] font-bold opacity-80 block mt-0.5">
                      مستحق حالياً
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xs rounded-xl text-xs font-black shadow-2xs">
                  <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                  <span>{label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Contact Administration upon Delay */}
      {paymentStatus?.has_delay && (
        <div className="p-5 bg-linear-to-r from-amber-500 to-amber-600 rounded-3xl text-slate-950 shadow-md shadow-amber-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="font-black text-sm mb-0.5">
              يوجد تأخير أو تسديد جزئي في الأقساط
            </h4>
            <p className="text-xs text-amber-950/80 font-medium">
              يرجى تسوية الوضعية المالية مع إدارة المدرسة لضمان استمرارية الخدمات.
            </p>
          </div>

          <button
            onClick={() => navigate('/parent/messages')}
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-950 hover:bg-slate-900 text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <PhoneCall className="w-4 h-4 text-amber-400" />
            <span>تواصل مع الإدارة</span>
          </button>
        </div>
      )}
    </div>
  );
}
