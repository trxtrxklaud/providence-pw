import { useState } from 'react';
import { KeyRound, Eye, EyeOff, CheckCircle2, AlertCircle, LogOut } from 'lucide-react';
import { adminService } from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';

interface AdminForcePasswordModalProps {
  onSuccess: () => void;
}

export default function AdminForcePasswordModal({ onSuccess }: AdminForcePasswordModalProps) {
  const { user, updateUser, logout } = useAuthStore();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentPassword.trim()) {
      setError('يرجى إدخال كلمة السر المؤقتة الحالية.');
      return;
    }
    if (newPassword.length < 8) {
      setError('يجب أن تتكون كلمة السر الجديدة من 8 أحرف أو أرقام على الأقل.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('تأكيد كلمة السر غير مطابق لكلمة السر الجديدة.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('يجب اختيار كلمة سر جديدة مختلفة عن كلمة السر المؤقتة.');
      return;
    }

    setLoading(true);
    try {
      await adminService.changeAdminPassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });
      updateUser({ must_change_password: false });
      setDone(true);
      setTimeout(() => {
        onSuccess();
      }, 900);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        (err?.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(' — ')
          : null) ||
        'تعذّر تحديث كلمة السر. تأكد من صحة كلمة السر المؤقتة.';
      setError(String(msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-500/30 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-200/70">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                تغيير كلمة السر المؤقتة إجباري
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                مرحباً بك <strong className="text-slate-800 dark:text-slate-200">{user?.first_name || (user as any)?.name || ''}</strong> — لحماية حسابك، يرجى تعيين كلمة سر خاصة بك قبل المتابعة.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              window.location.href = '/login';
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            title="تسجيل الخروج"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {done ? (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="text-sm font-black text-emerald-900">تم تحديث كلمة السر بنجاح!</p>
            <p className="text-xs text-emerald-700">جارٍ نقلك إلى لوحة الإدارة...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs font-bold text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                كلمة السر المؤقتة الحالية
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="أدخل كلمة السر المؤقتة أو رقم الدخول الحالي"
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-3 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                كلمة السر الجديدة (8 أحرف أو أرقام على الأقل)
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-3 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                تأكيد كلمة السر الجديدة
              </label>
              <input
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-3 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                dir="ltr"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-black text-xs shadow-md shadow-amber-500/25 disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading ? 'جارٍ حفظ كلمة السر الجديدة...' : 'اعتماد كلمة السر الجديدة والمتابعة'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
