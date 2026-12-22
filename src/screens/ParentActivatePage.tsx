import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ShieldAlert, CheckCircle2, LogOut } from 'lucide-react';
import { api } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { requestSafeLogout } from '@/lib/logoutGuard';

export default function ParentActivatePage() {
  const [activationCode, setActivationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);

  const updateUser = useAuthStore((s) => s.updateUser);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleaned = activationCode.trim();
    if (cleaned.length < 6) {
      setError('يرجى إدخال كود التفعيل المكون من 6 أرقام كاملاً.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/parent/activation/verify', { code: cleaned });
      if (res.data?.success) {
        updateUser({
          activation_status: 'activated',
          activation_source: 'code',
        });
        setSuccess('تم تفعيل حسابك بنجاح! جميع بيانات أبنائك وتقدمهم محفوظة.');
        window.setTimeout(() => {
          navigate('/parent/dashboard', { replace: true });
        }, 700);
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string; remaining_attempts?: number } } };
      const resData = axiosErr.response?.data;
      if (typeof resData?.remaining_attempts === 'number') {
        setRemainingAttempts(resData.remaining_attempts);
      }
      setError(resData?.message || 'كود التفعيل غير صالح أو منتهي الصلاحية. يرجى التواصل مع إدارة المدرسة.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await requestSafeLogout(() => navigate('/login', { replace: true }));
  };

  return (
    <div className="max-w-md mx-auto mt-4 bg-white dark:bg-slate-900 border border-black dark:border-slate-700 rounded-[24px] p-6 shadow-md space-y-5" dir="rtl">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-900/30 border border-black/20 flex items-center justify-center mx-auto text-amber-700 dark:text-amber-300">
          <KeyRound className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">
          يتطلب الحساب كود تفعيل
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
          انتهت فترة التجربة المجانية. جميع بيانات أبنائك وتقدمهم ورسوماتهم محفوظة بالكامل — أدخل كود التفعيل الممنوح من إدارة مركّب العناية لاستئناف الدخول فوراً.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
          <div>
            <p>{error}</p>
            {remainingAttempts !== null && remainingAttempts > 0 && (
              <p className="text-[11px] mt-0.5">المحاولات المتبقية: {remainingAttempts} من 5</p>
            )}
          </div>
        </div>
      )}

      {success && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1.5 text-center">
            كود التفعيل (6 أرقام)
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="• • • • • •"
            value={activationCode}
            onChange={(e) => setActivationCode(e.target.value.replace(/[^0-9]/g, ''))}
            dir="ltr"
            required
            className="w-full p-3.5 bg-white dark:bg-slate-800 border-2 border-black dark:border-slate-600 rounded-2xl text-center font-mono text-2xl tracking-widest font-black text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <button
          type="submit"
          disabled={loading || activationCode.length < 6}
          className="w-full bg-black hover:opacity-90 active:scale-95 text-white rounded-full py-3 px-4 text-xs font-black flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <KeyRound className="w-4 h-4" />
          <span>{loading ? 'جاري التحقق من الكود...' : 'تأكيد كود التفعيل والمتابعة'}</span>
        </button>
      </form>

      <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400 font-semibold">
          للحصول على كود التفعيل تواصل مع الإدارة
        </span>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1 text-rose-600 font-bold hover:underline cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>خروج</span>
        </button>
      </div>
    </div>
  );
}
