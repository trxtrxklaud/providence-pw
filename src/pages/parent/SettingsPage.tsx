import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { requestSafeLogout } from '../../lib/logoutGuard';
import { parentAPI } from '../../services/parentApi';
import {
  APP_BUILD_ID,
  applyPwaUpdate,
  checkForPwaUpdateManually,
  isPwaUpdateAvailable,
  subscribePwaUpdate,
} from '../../components/PwaUpdatePrompt';
import {
  isPdfSoundEnabled,
  playPdfNotificationChime,
  setPdfSoundEnabled,
} from '../../lib/pdfNotificationSound';
import {
  isPaymentSoundEnabled,
  playPaymentNotificationChime,
  setPaymentSoundEnabled,
} from '../../lib/paymentNotificationSound';
import {
  User,
  Lock,
  Moon,
  Sun,
  LogOut,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Volume2,
  VolumeX,
  RefreshCw,
} from 'lucide-react';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuthStore();

  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return document.documentElement.classList.contains('dark') ||
      localStorage.getItem('theme') === 'dark';
  });

  const [pdfSoundOn, setPdfSoundOn] = useState(() => isPdfSoundEnabled());
  const [paymentSoundOn, setPaymentSoundOn] = useState(() => isPaymentSoundEnabled());
  const [testingPaymentSound, setTestingPaymentSound] = useState(false);

  const [updateCheckStatus, setUpdateCheckStatus] = useState<
    'idle' | 'checking' | 'available' | 'latest' | 'error'
  >(() => (isPwaUpdateAvailable() ? 'available' : 'idle'));
  const [applyingUpdate, setApplyingUpdate] = useState(false);

  useEffect(() => {
    return subscribePwaUpdate(() => {
      if (isPwaUpdateAvailable()) {
        setUpdateCheckStatus('available');
      }
    });
  }, []);

  const handleCheckUpdates = async () => {
    setUpdateCheckStatus('checking');
    const result = await checkForPwaUpdateManually();
    if (result === 'update-available') {
      setUpdateCheckStatus('available');
    } else if (result === 'up-to-date') {
      setUpdateCheckStatus('latest');
      window.setTimeout(() => {
        setUpdateCheckStatus((prev) => (prev === 'latest' ? 'idle' : prev));
      }, 4000);
    } else {
      setUpdateCheckStatus('error');
    }
  };

  const handleApplyManualUpdate = async () => {
    setApplyingUpdate(true);
    try {
      await applyPwaUpdate();
    } finally {
      setApplyingUpdate(false);
    }
  };

  const togglePdfSound = () => {
    const next = !pdfSoundOn;
    setPdfSoundEnabled(next);
    setPdfSoundOn(next);
    if (next) {
      void playPdfNotificationChime({ force: true });
    }
  };

  const handleTestPaymentSound = () => {
    setTestingPaymentSound(true);
    void playPaymentNotificationChime({ force: true });
    window.setTimeout(() => setTestingPaymentSound(false), 4000);
  };

  const togglePaymentSound = () => {
    const next = !paymentSoundOn;
    setPaymentSoundEnabled(next);
    setPaymentSoundOn(next);
    if (next) {
      handleTestPaymentSound();
    }
  };

  const toggleDarkMode = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDarkMode(true);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingProfile(true);
    setProfileSuccess(false);

    try {
      await parentAPI.updateProfile({ first_name: firstName, last_name: lastName });
      updateUser({
        first_name: firstName,
        last_name: lastName,
      });
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'تعذر تحديث البيانات');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.length < 6) {
      setPasswordError('يجب ألا تقل كلمة المرور عن 6 أحرف أو أرقام');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('كلمتا المرور غير متطابقتين');
      return;
    }

    setUpdatingPassword(true);
    try {
      await parentAPI.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'تعذر تغيير كلمة المرور';
      setPasswordError(msg);
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleLogout = async () => {
    await requestSafeLogout(() => navigate('/login'));
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer shadow-xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">إعدادات الحساب ⚙️</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تعديل البيانات الشخصية، كلمة المرور وتفضيلات العرض
            </p>
          </div>
        </div>
      </div>

      {/* 1. Profile Info Form */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>البيانات الشخصية</span>
        </h3>

        {profileSuccess && (
          <div className="p-3 mb-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-2xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>تم تحديث البيانات بنجاح</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                الاسم الشخصي:
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                اللقب:
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              رقم الهاتف المعتمد (للدخول):
            </label>
            <input
              type="text"
              disabled
              value={user?.phone || ''}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={updatingProfile}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              {updatingProfile ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Change Password Form */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>تغيير كلمة المرور</span>
        </h3>

        {passwordSuccess && (
          <div className="p-3 mb-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-2xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>تم تغيير كلمة المرور بنجاح</span>
          </div>
        )}

        {passwordError && (
          <div className="p-3 mb-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-2xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{passwordError}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              كلمة المرور الحالية:
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                كلمة المرور الجديدة:
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                تأكيد الجديدة:
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={updatingPassword}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              {updatingPassword ? 'جارٍ التحديث...' : 'تحديث كلمة المرور'}
            </button>
          </div>
        </form>
      </div>

      {/* 3. Appearance & Preferences */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-2">
          التفضيلات والعرض
        </h3>

        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-2.5">
            {isDarkMode ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                المظهر الداكن (Dark Mode)
              </span>
              <span className="text-[11px] text-slate-400">
                {isDarkMode ? 'الوضع الليلي مفعّل' : 'الوضع النهاري مفعّل'}
              </span>
            </div>
          </div>

          <button
            onClick={toggleDarkMode}
            className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
              isDarkMode ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
          </button>
        </div>

        {/* صوت إشعارات ملفات PDF */}
        <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-2.5 min-w-0">
            {pdfSoundOn ? (
              <Volume2 className="w-5 h-5 text-[#c42e75] shrink-0" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400 shrink-0" />
            )}
            <div className="min-w-0">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                صوت إشعارات ملفات PDF
              </span>
              <span className="text-[11px] text-slate-400 block">
                {pdfSoundOn
                  ? 'تشغيل تنبيه صوتي قصير عند وصول قصة أو تمارين جديدة'
                  : 'التنبيه الصوتي متوقف'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pdfSoundOn && (
              <button
                type="button"
                onClick={() => void playPdfNotificationChime({ force: true })}
                className="px-2.5 py-1 rounded-lg bg-pink-50 dark:bg-pink-950/50 text-[#c42e75] dark:text-pink-300 text-[11px] font-bold hover:bg-pink-100 cursor-pointer"
              >
                تجربة
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={pdfSoundOn}
              aria-label="تشغيل أو إيقاف صوت إشعارات ملفات PDF"
              onClick={togglePdfSound}
              className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                pdfSoundOn ? 'bg-[#c42e75] justify-end' : 'bg-slate-300 dark:bg-slate-600 justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
            </button>
          </div>
        </div>

        {/* صوت إشعارات دفع الأقساط */}
        <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-2.5 min-w-0">
            {paymentSoundOn ? (
              <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400 shrink-0" />
            )}
            <div className="min-w-0">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                صوت إشعارات دفع الأقساط
              </span>
              <span className="text-[11px] text-slate-400 block">
                {paymentSoundOn
                  ? 'نغمة طويلة وواضحة (4 ثوانٍ) عند تسجيل دفع قسط جديد'
                  : 'التنبيه الصوتي متوقف'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {paymentSoundOn && (
              <button
                type="button"
                onClick={handleTestPaymentSound}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
              >
                {testingPaymentSound ? 'جاري التشغيل...' : 'تجربة'}
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={paymentSoundOn}
              aria-label="تشغيل أو إيقاف صوت إشعارات دفع الأقساط"
              onClick={togglePaymentSound}
              className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                paymentSoundOn ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-600 justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-teal-500" />
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                لغة التطبيق
              </span>
              <span className="text-[11px] text-slate-400">
                العربية (تونس)
              </span>
            </div>
          </div>
          <span className="text-xs font-bold text-slate-400">افتراضي</span>
        </div>

        {/* تحديث التطبيق */}
        <div className="pt-2 space-y-2.5" data-testid="settings-pwa-update-section">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <RefreshCw
                className={`w-5 h-5 text-[#c42e75] dark:text-pink-400 shrink-0 ${
                  updateCheckStatus === 'checking' || applyingUpdate ? 'animate-spin' : ''
                }`}
              />
              <div className="min-w-0">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                  تحديث التطبيق
                </span>
                <span className="text-[11px] text-slate-400 font-mono block" dir="ltr">
                  Build: {APP_BUILD_ID}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCheckUpdates()}
              disabled={updateCheckStatus === 'checking' || applyingUpdate}
              data-testid="settings-check-updates-btn"
              className="shrink-0 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {updateCheckStatus === 'checking' ? 'جارٍ التحقق...' : 'التحقق من التحديثات'}
            </button>
          </div>

          {updateCheckStatus === 'available' && (
            <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-pink-50 dark:bg-pink-950/40 border border-pink-200 dark:border-pink-800/60">
              <span className="text-xs font-bold text-[#c42e75] dark:text-pink-300">
                يتوفر تحديث
              </span>
              <button
                type="button"
                onClick={() => void handleApplyManualUpdate()}
                disabled={applyingUpdate}
                className="px-3 py-1.5 rounded-xl bg-[#c42e75] hover:bg-[#a92463] text-white text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-60"
              >
                {applyingUpdate ? 'جارٍ التحديث...' : 'تحديث الآن'}
              </button>
            </div>
          )}

          {updateCheckStatus === 'latest' && (
            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>أنت تستخدم أحدث نسخة</span>
            </div>
          )}

          {updateCheckStatus === 'error' && (
            <div className="p-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>تعذر التحقق. تحقق من الاتصال.</span>
            </div>
          )}
        </div>
      </div>

      {/* 4. Logout Action */}
      <button
        onClick={handleLogout}
        className="w-full py-3.5 px-4 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-black rounded-2xl border border-rose-200/80 dark:border-rose-900/60 flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
      >
        <LogOut className="w-4 h-4" />
        <span>تسجيل الخروج</span>
      </button>
    </div>
  );
}
