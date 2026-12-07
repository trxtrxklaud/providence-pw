import React, { useEffect, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  Users,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  Phone,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { useAppStore } from '../store/useAppStore';
import { BRAND } from '@/brand';
import BookLogoIntro from '@/components/brand/BookLogoIntro';
import { TeacherForcePasswordModal } from '@/components/auth/TeacherForcePasswordModal';
import { InstallPrompt } from '@/components/layout/InstallPrompt';

const FENNEC_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261016_125941_6c5f1180-2f4e-44ec-b90c-aa0b05e5109b.mp4';
const FENNEC_COVER_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261016_125845_ec7f8569-08dd-4a78-8310-9e094f5dd0a3.png';

export type RoleType = 'parent' | 'teacher' | 'teacher_female' | 'admin';

interface RoleOption {
  key: RoleType;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  hint: string;
  badgeText: string;
}

const ROLES: RoleOption[] = [
  {
    key: 'parent',
    label: 'ولي أمر',
    shortLabel: 'ولي أمر',
    icon: Users,
    hint: 'متابعة النتائج، الغيابات، الأنشطة وجدول الأوقات',
    badgeText: 'بوابة الأولياء',
  },
  {
    key: 'teacher',
    label: 'معلّم',
    shortLabel: 'معلّم',
    icon: BookOpen,
    hint: 'إدارة الأقسام، تسجيل الغيابات ومتابعة التمارين',
    badgeText: 'بوابة الأساتذة',
  },
  {
    key: 'teacher_female',
    label: 'معلّمة',
    shortLabel: 'معلّمة',
    icon: GraduationCap,
    hint: 'متابعة التلاميذ، الواجبات والأنشطة الصفية',
    badgeText: 'بوابة المعلّمات',
  },
  {
    key: 'admin',
    label: 'إدارة',
    shortLabel: 'إدارة',
    icon: ShieldCheck,
    hint: 'متابعة التسجيلات والتنظيم المدرسي الشامل',
    badgeText: 'الإدارة المركزية',
  },
];

export default function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const nextParam = searchParams.get('next') || '';
  const teacherNextTarget = nextParam.startsWith('/teacher/school-files') ? nextParam : '';
  const urlRole = searchParams.get('role') as RoleType;
  const initialRole = ROLES.some((r) => r.key === urlRole)
    ? urlRole
    : (teacherNextTarget ? 'teacher' : 'parent');

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<RoleType>(initialRole);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [errorNudge, setErrorNudge] = useState(false);
  const [cardEnterDone, setCardEnterDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const isOffline = useAppStore((state) => state.isOffline);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [forcePasswordChange, setForcePasswordChange] = useState<{
    open: boolean;
    phone: string;
    currentPassword?: string;
  }>({
    open: false,
    phone: '',
    currentPassword: '',
  });

  useEffect(() => {
    try {
      const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = (ev: MediaQueryListEvent) => setPrefersReducedMotion(ev.matches);
      mql.addEventListener('change', onChange);

      let timerId: number | null = null;
      const idleWin = window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      let idleId: number | null = null;
      const enableMedia = () => setMediaReady(true);
      if (navigator.onLine) {
        if (typeof idleWin.requestIdleCallback === 'function') {
          idleId = idleWin.requestIdleCallback(enableMedia, { timeout: 800 });
        } else {
          timerId = window.setTimeout(enableMedia, 180);
        }
      }

      return () => {
        mql.removeEventListener('change', onChange);
        if (idleId !== null && typeof idleWin.cancelIdleCallback === 'function') {
          idleWin.cancelIdleCallback(idleId);
        }
        if (timerId !== null) window.clearTimeout(timerId);
      };
    } catch {
      return undefined;
    }
  }, []);

  const { login } = useAuthStore();
  const navigate = useNavigate();

  const currentRole = ROLES.find((r) => r.key === role) || ROLES[0];

  const triggerError = (message: string) => {
    setError(message);
    setErrorNudge(false);
    window.requestAnimationFrame(() => {
      setErrorNudge(true);
    });
  };

  const handleRoleChange = (newRole: RoleType) => {
    console.log('Selected role:', newRole);
    setRole(newRole);
    setSearchParams({ role: newRole }, { replace: true });
    setError('');
    setErrorNudge(false);
  };

  const handleLogin = async (
    e?: React.FormEvent,
    customEmail?: string,
    customPhone?: string,
    customRole?: RoleType
  ) => {
    if (e) e.preventDefault();
    const activeRole = customRole || role;
    const targetEmail = (customEmail || email).trim();
    const targetPhone = (customPhone || phone).trim();

    if (!targetEmail || !targetPhone) {
      triggerError(
        activeRole === 'teacher' || activeRole === 'teacher_female'
          ? 'يرجى إدخال رقم الهاتف وكلمة المرور'
          : 'الرجاء إدخال البريد الإلكتروني وكلمة السر'
      );
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      triggerError('أنت غير متصل بالإنترنت. يرجى الاتصال لتسجيل الدخول.');
      return;
    }

    // بوابة المعلم/المعلمة: دخول موحد برقم الهاتف وكلمة المرور عبر login-by-phone
    if (activeRole === 'teacher' || activeRole === 'teacher_female') {
      const cleanPhone = targetEmail.replace(/\s+/g, '');
      const cleanPassword = targetPhone.trim();

      setError('');
      setErrorNudge(false);
      setLoading(true);

      try {
        const response = await api.post('/auth/login-by-phone', {
          phone: cleanPhone,
          password: cleanPassword,
        });

        const data = response.data?.data;
        if (data?.access_token) {
          const mustChange = Boolean(data.must_change_password);
          login(data.access_token, data.user, data.profile, 'teacher');

          if (mustChange) {
            localStorage.setItem('providence_must_change_password', 'true');
            setForcePasswordChange({
              open: true,
              phone: cleanPhone,
              currentPassword: cleanPassword,
            });
            return;
          }

          localStorage.removeItem('providence_must_change_password');
          navigate(teacherNextTarget || '/teacher/dashboard');
          return;
        } else {
          triggerError('بيانات الدخول غير صحيحة، يرجى المحاولة ثانية.');
        }
      } catch (err: any) {
        console.error('Teacher login error:', err);
        triggerError(
          err.response?.data?.message ||
            'فشل تسجيل الدخول. تأكد من صحة رقم الهاتف وكلمة المرور.'
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    const payload = {
      email: targetEmail,
      phone: targetPhone,
      role: activeRole,
    };

    console.log('Selected role:', activeRole);
    console.log('Payload:', payload);

    setError('');
    setErrorNudge(false);
    setLoading(true);

    try {
      const response = await api.post('/auth/gmail-login', payload);
      const data = response.data?.data;

      if (data?.access_token) {
        const serverRole = data.user?.role || data.role;
        const normalizedServerRole = String(
          typeof serverRole === 'string' ? serverRole : serverRole?.name || ''
        ).toLowerCase();

        // 1. فحص صارم: مطابقة نوع البوابة المختارة مع الدور الفعلي للحساب
        let isAuthorizedForPortal = false;
        if (activeRole === 'parent') {
          isAuthorizedForPortal = normalizedServerRole === 'parent';
        } else if (activeRole === 'admin') {
          isAuthorizedForPortal = ['admin', 'super-admin', 'cashier', 'accountant'].includes(normalizedServerRole);
        }

        if (!isAuthorizedForPortal) {
          if (['admin', 'super-admin', 'cashier', 'accountant'].includes(normalizedServerRole)) {
            triggerError('هذا الحساب مخصص للإدارة ولا يمكن الدخول به في بوابة الأولياء. يرجى التبديل إلى بوابة «إدارة» في الأعلى.');
          } else if (normalizedServerRole === 'parent') {
            triggerError('هذا الحساب خاص بأولياء الأمور فقط. يرجى التبديل إلى بوابة «ولي أمر» لتسجيل الدخول.');
          } else {
            triggerError('نوع الحساب لا يطابق البوابة المحددة. يرجى اختيار البوابة الصحيحة لحسابك.');
          }
          return;
        }

        // 2. عند التطابق الصارم: حفظ الجلسة والتوجيه إلى اللوحة الصحيحة
        const finalRole = activeRole === 'admin'
          ? (['admin', 'super-admin', 'cashier', 'accountant'].includes(normalizedServerRole) ? normalizedServerRole : 'admin')
          : 'parent';

        console.log('Login success! Verified portal & role:', finalRole);

        login(data.access_token, data.user, undefined, finalRole);

        if (['admin', 'super-admin', 'cashier', 'accountant'].includes(finalRole)) {
          navigate('/admin');
        } else {
          navigate('/parent/dashboard');
        }
      } else {
        triggerError('بيانات الدخول غير صحيحة، يرجى المحاولة ثانية');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      triggerError(
        err.response?.data?.message ||
          'فشل تسجيل الدخول. تأكد من صحة البريد الإلكتروني ورقم الهاتف المسجلين.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-role={role}
      className="enaya-fennec-login-shell min-h-dvh relative flex flex-col justify-between overflow-x-clip font-readex"
      dir="rtl"
    >
      {/* ── 1. خلفية المشهد الكاملة من الحافة للحافة + تظليل موضعي يحافظ على ظهور المشهد ── */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        {!isOffline && (
          <img
            src={FENNEC_COVER_URL}
            alt=""
            className="enaya-fennec-cover absolute inset-0 w-full h-full object-cover"
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
        )}
        {mediaReady && !isOffline && !prefersReducedMotion && !videoFailed && (
          <video
            src={FENNEC_VIDEO_URL}
            poster={FENNEC_COVER_URL}
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            onError={() => setVideoFailed(true)}
            className="enaya-fennec-video absolute inset-0 w-full h-full object-cover"
            data-testid="enaya-fennec-video"
          />
        )}
        <div
          className="enaya-login-backdrop-overlay absolute inset-0 pointer-events-none"
          data-testid="enaya-login-backdrop-overlay"
        />
      </div>

      {/* ── 2. شريط الهوية العلوي المدمج (كبسولة الهوية بأسلوب FENNEC) ── */}
      <header className="relative z-10 w-full max-w-6xl mx-auto pt-safe px-4 sm:px-8 pt-3 sm:pt-5 flex items-center justify-between gap-2">
        <div className="enaya-fennec-brand-capsule inline-flex items-center gap-2.5 pl-3.5 pr-1.5 py-1 rounded-full">
          <img
            src={BRAND.logo}
            alt={BRAND.name}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover bg-white ring-1 ring-amber-300/70 shrink-0"
          />
          <span className="enaya-fennec-capsule-name text-xs sm:text-sm font-extrabold tracking-tight">
            {BRAND.shortName}
          </span>
          <span className="enaya-fennec-capsule-sep text-[10px] opacity-60">•</span>
          <span className="enaya-fennec-capsule-sub text-[11px] font-semibold font-sans" dir="ltr">
            La Providence
          </span>
        </div>

        <div
          className="enaya-fennec-location-pill px-3 py-1 rounded-full text-[11px] font-semibold font-sans tracking-wide"
          dir="ltr"
        >
          Sidi Bouzid · TN
        </div>
      </header>

      {/* بطاقة التثبيت: تظهر في الدخول مباشرة (المتصفح)، وتُخفى عند التثبيت/الوضع المستقل/الرفض */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8">
        <InstallPrompt />
      </div>

      {/* ── 3. التكوين الرئيسي: مساحتان على الحاسوب (المشهد والنص التربوي / نموذج الدخول المدمج)، وتتابع عمودي متوازن على الهاتف ── */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-2.5 sm:py-6 flex flex-col lg:grid lg:grid-cols-12 lg:items-center justify-center gap-3.5 sm:gap-6 lg:gap-10">
        {/* المساحة الأولى: مسرح المشهد (الشعار + الثعلب ثلاثي الأبعاد) والنص التربوي مباشرة فوق المشهد بلا صندوق منفصل */}
        <section className="enaya-fennec-scene-hero lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-right justify-center py-1 sm:py-3">
          <div className={errorNudge ? 'enaya-error-nudge mb-1.5 sm:mb-3' : 'mb-1.5 sm:mb-3'}>
            <BookLogoIntro />
          </div>

          <p
            className="enaya-login-subtitle text-[10px] sm:text-xs font-bold tracking-[0.12em] uppercase font-sans mb-1"
            dir="ltr"
          >
            Complexe Scolaire La Providence — Sidi Bouzid
          </p>

          <h1 className="enaya-login-title text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-tight">
            {BRAND.name}
          </h1>

          <div className="mt-1.5 sm:mt-3 space-y-0.5 sm:space-y-1 max-w-lg">
            <p className="enaya-login-quote-ar text-sm sm:text-xl lg:text-2xl font-extrabold leading-snug" dir="rtl">
              «التعليم ضوء يرشد المستقبل»
            </p>
            <p
              className="enaya-login-quote-fr text-xs sm:text-sm lg:text-base font-medium leading-relaxed font-sans"
              dir="ltr"
            >
              «L’éducation est la lumière qui guide l’avenir»
            </p>
          </div>
        </section>

        {/* المساحة الثانية: نموذج الدخول المدمج بأقل ارتفاع ممكن */}
        <section className="lg:col-span-5 w-full max-w-[388px] mx-auto lg:mr-auto lg:ml-0">
          <div
            onAnimationEnd={(ev) => {
              if (ev.animationName === 'enaya-card-enter') {
                setCardEnterDone(true);
              }
              if (ev.animationName === 'enaya-error-nudge') {
                setErrorNudge(false);
              }
            }}
            className={`enaya-login-card ${!cardEnterDone ? 'enaya-login-card-enter' : ''} w-full rounded-2xl p-4 sm:p-5 ${
              errorNudge ? 'enaya-error-nudge' : ''
            }`}
          >
            {/* عنوان النموذج يتضمن اسم البوابة المختارة */}
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="enaya-login-form-title text-sm sm:text-base font-extrabold leading-snug">
                  الدخول — {currentRole.badgeText}
                </h2>
                <p className="enaya-login-form-hint text-[11px] leading-normal mt-0.5">
                  {currentRole.hint}
                </p>
              </div>
            </div>

            {/* شريط اختيار البوابة المدمج (Small Segmented Strip) */}
            <div
              className="enaya-portal-strip grid grid-cols-4 gap-1 p-1 rounded-xl mb-3"
              role="tablist"
              aria-label="اختيار نوع البوابة"
            >
              {ROLES.map((roleItem) => {
                const Icon = roleItem.icon;
                const isActive = role === roleItem.key;
                return (
                  <button
                    key={roleItem.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleRoleChange(roleItem.key)}
                    className={`enaya-portal-tab flex items-center justify-center gap-1 h-8 sm:h-8.5 px-1.5 rounded-lg text-[11px] font-bold transition-all duration-150 cursor-pointer ${
                      isActive ? 'is-active' : ''
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{roleItem.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* تنبيه الخطأ عند حدوثه */}
            {error && (
              <div
                role="alert"
                className="enaya-login-error-box mb-3 px-3 py-2 rounded-xl text-xs font-semibold leading-snug flex items-center justify-center gap-2 text-center"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* نموذج الدخول المدمج */}
            <form onSubmit={(e) => handleLogin(e)} className="space-y-2.5">
              <div>
                <label
                  htmlFor="login-email"
                  className="enaya-login-label block text-[11px] font-bold mb-1 text-right"
                >
                  {role === 'admin'
                    ? 'اسم المستخدم أو البريد الإداري'
                    : role === 'teacher' || role === 'teacher_female'
                    ? 'رقم الهاتف المسجل (اسم المستخدم)'
                    : 'البريد الإلكتروني (Gmail)'}
                </label>
                <div className="relative">
                  <input
                    id="login-email"
                    type={role === 'teacher' || role === 'teacher_female' ? 'tel' : 'text'}
                    autoComplete="username"
                    placeholder={
                      role === 'admin'
                        ? 'admin أو البريد الإداري'
                        : role === 'teacher' || role === 'teacher_female'
                        ? 'مثال: 40211546'
                        : 'parent@gmail.com'
                    }
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    dir="ltr"
                    required
                    className="enaya-login-input w-full h-[44px] min-h-[44px] text-sm px-3.5 pl-10 rounded-xl outline-none transition-all duration-150"
                  />
                  <div className="enaya-login-input-icon absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    {role === 'teacher' || role === 'teacher_female' ? (
                      <Phone className="w-4 h-4" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="login-password"
                    className="enaya-login-label block text-[11px] font-bold text-right"
                  >
                    {role === 'admin'
                      ? 'كلمة السر الإدارية'
                      : role === 'teacher' || role === 'teacher_female'
                      ? 'كلمة المرور'
                      : 'كلمة السر (رقم الهاتف المسجل)'}
                  </label>
                  {(role === 'teacher' || role === 'teacher_female') && (
                    <span className="enaya-login-subhint text-[10px] font-semibold">
                      (رقم الهاتف لأول دخول)
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    dir="ltr"
                    required
                    className="enaya-login-input w-full h-[44px] min-h-[44px] text-sm px-3.5 pr-3.5 pl-16 rounded-xl outline-none transition-all duration-150"
                  />
                  <div className="enaya-login-input-icon absolute inset-y-0 left-0 pl-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                      className="enaya-login-eye-btn p-1 rounded-md cursor-pointer transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <Lock className="w-3.5 h-3.5 opacity-75" />
                  </div>
                </div>
              </div>

              {/* زر الدخول المدمج والمختصر */}
              <button
                type="submit"
                disabled={loading || !email.trim() || !phone.trim()}
                className="enaya-login-submit-btn w-full h-[44px] min-h-[44px] mt-1 text-sm font-extrabold rounded-xl flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed active:scale-[0.99]"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>جاري تسجيل الدخول...</span>
                  </div>
                ) : (
                  <>
                    <span>تسجيل الدخول</span>
                    <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </form>

            {/* رابط ثانوي واضح لإنشاء الحساب بدلاً من زر ضخم ينافس زر الدخول */}
            {role === 'parent' ? (
              <div className="enaya-login-card-footer mt-3 pt-2.5 flex items-center justify-center gap-1.5 text-xs">
                <span className="enaya-login-form-hint">ولي أمر جديد بالمؤسسة؟</span>
                <Link
                  to="/register"
                  className="enaya-login-register-link font-extrabold underline underline-offset-4 transition-colors"
                >
                  إنشاء حساب جديد
                </Link>
              </div>
            ) : (
              <div className="enaya-login-card-footer mt-3 pt-2.5 text-center">
                <p className="enaya-login-form-hint text-[11px] leading-snug">
                  تُنشأ الحسابات المهنية من قبل الإدارة؛ عند فقدان البيانات راجع الإدارة.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* ── 4. تذييل مدمج وخفيف ── */}
      <footer className="enaya-login-footer relative z-10 pb-safe px-4 pb-2.5 pt-1 text-center text-[11px] font-medium">
        <p>
          جميع الحقوق محفوظة © {new Date().getFullYear()} — {BRAND.name}
        </p>
      </footer>

      {/* نافذة إجبار تغيير كلمة المرور للمعلم */}
      <TeacherForcePasswordModal
        isOpen={forcePasswordChange.open}
        phone={forcePasswordChange.phone}
        initialCurrentPassword={forcePasswordChange.currentPassword}
        onSuccess={() => {
          localStorage.removeItem('providence_must_change_password');
          setForcePasswordChange({ open: false, phone: '', currentPassword: '' });
          navigate(teacherNextTarget || '/teacher/dashboard');
        }}
      />
    </div>
  );
}
