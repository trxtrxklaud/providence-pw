import React, { useState, useEffect } from 'react';
import { ShieldAlert, KeyRound, Eye, EyeOff, CheckCircle2, ArrowRight } from 'lucide-react';
import { teacherAPI } from '@/services/teacherApi';

interface TeacherForcePasswordModalProps {
  isOpen: boolean;
  phone: string;
  initialCurrentPassword?: string;
  onSuccess: () => void;
}

export const TeacherForcePasswordModal: React.FC<TeacherForcePasswordModalProps> = ({
  isOpen,
  phone,
  initialCurrentPassword = '',
  onSuccess,
}) => {
  const [currentPassword, setCurrentPassword] = useState(initialCurrentPassword || phone);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (initialCurrentPassword) {
      setCurrentPassword(initialCurrentPassword);
    } else if (phone && !currentPassword) {
      setCurrentPassword(phone);
    }
  }, [initialCurrentPassword, phone]);

  if (!isOpen) return null;

  const cleanPhone = phone.replace(/\D/g, '');
  const cleanNew = newPassword.replace(/\D/g, '');
  const isPhonePassword = newPassword.trim() === phone.trim() || (cleanNew && cleanNew === cleanPhone);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentPassword.trim()) {
      setError('يرجى إدخال كلمة المرور الحالية.');
      return;
    }

    if (newPassword.length < 6) {
      setError('كلمة المرور الجديدة يجب أن تتكون من 6 أحرف أو أرقام على الأقل.');
      return;
    }

    if (isPhonePassword) {
      setError('لا يمكن استخدام رقم الهاتف ككلمة مرور جديدة. يرجى اختيار كلمة مرور شخصية قوية.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين.');
      return;
    }

    setLoading(true);
    try {
      await teacherAPI.changePassword({
        current_password: currentPassword.trim(),
        new_password: newPassword.trim(),
      });

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1000);
    } catch (err: any) {
      const msg =
        err?.response?.data?.errors?.new_password?.[0] ||
        err?.response?.data?.errors?.current_password?.[0] ||
        err?.response?.data?.message ||
        'حدث خطأ أثناء تغيير كلمة المرور. تأكد من صحة كلمة المرور الحالية.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm" dir="rtl">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <KeyRound className="w-8 h-8 stroke-[1.75]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            تعيين كلمة مرور جديدة
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
            لأمان حسابك، يجب تعيين كلمة مرور شخصية جديدة للاستمرار في استخدام بوابة الأساتذة.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs rounded-xl flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {success ? (
          <div className="py-6 text-center space-y-3">
            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
              تم تحديث كلمة المرور بنجاح!
            </p>
            <p className="text-xs text-slate-500">جاري الدخول إلى لوحة التحكم...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* كلمة المرور الحالية */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                كلمة المرور الحالية
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  placeholder="رقم الهاتف (الافتراضي)"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  dir="ltr"
                  required
                  className="w-full h-12 px-3.5 pl-10 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* كلمة المرور الجديدة */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                كلمة المرور الجديدة
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  placeholder="لا تقل عن 6 أحرف أو أرقام"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  dir="ltr"
                  required
                  className="w-full h-12 px-3.5 pl-10 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {isPhonePassword && newPassword.length > 0 && (
                <p className="text-[11px] text-rose-500 mt-1 font-medium">
                  لا يمكن اختيار رقم الهاتف ككلمة مرور جديدة.
                </p>
              )}
            </div>

            {/* تأكيد كلمة المرور الجديدة */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                تأكيد كلمة المرور الجديدة
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="أعد إدخال كلمة المرور الجديدة"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  dir="ltr"
                  required
                  className="w-full h-12 px-3.5 pl-10 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                <p className="text-[11px] text-rose-500 mt-1 font-medium">
                  كلمتا المرور غير متطابقتين.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !newPassword || newPassword !== confirmPassword || Boolean(isPhonePassword)}
              className="w-full h-12 mt-2 font-bold text-white bg-amber-600 hover:bg-amber-700 active:scale-[0.99] rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-amber-600/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <span>جاري الحفظ...</span>
              ) : (
                <>
                  <span>حفظ كلمة المرور والمتابعة</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
