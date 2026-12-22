import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { KeyRound, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';
import BackButton from '../components/layout/BackButton';

export default function ParentRegister() {
  const [step, setStep] = useState<1 | 2 | 3>(() => {
    const s = new URLSearchParams(window.location.search).get('step');
    return s === '3' ? 3 : s === '2' ? 2 : 1;
  });
  const [pseudo, setPseudo] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [studentNames, setStudentNames] = useState<string[]>([]);
  
  // Phase 3: Activation Code States
  const [activationCode, setActivationCode] = useState('');
  const [pendingAuth, setPendingAuth] = useState<any>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [retryAfter, setRetryAfter] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuthStore();
  const navigate = useNavigate();

  // Decrement retryAfter countdown
  useEffect(() => {
    if (retryAfter === null || retryAfter <= 0) return;

    timerRef.current = setInterval(() => {
      setRetryAfter((prev) => {
        if (prev === null || prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [retryAfter]);

  // Format seconds to MM:SS
  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 1. طلب رمز التحقق للبريد
  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!pseudo.trim() || !email.trim() || !phone.trim()) {
      setError('يرجى ملء جميع الحقول المطلوبة.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/parent/request-code', {
        pseudo: pseudo.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });

      const data = response.data;
      if (data?.success) {
        setDevCode(data.dev_code || '');
        setStudentNames(data.students_names || []);
        setSuccessMessage(data.message || 'تم إرسال رمز التحقق إلى بريدك الإلكتروني.');
        setStep(2);
      }
    } catch (err: any) {
      console.error('Request code error:', err);
      setError(
        err.response?.data?.message || 'تعذر إرسال رمز التحقق. يرجى التأكد من صحة رقم الهاتف والبريد.'
      );
    } finally {
      setLoading(false);
    }
  };

  // 2. التحقق من كود البريد
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!code.trim()) {
      setError('يرجى إدخال رمز التحقق المكون من 6 أرقام.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/parent/verify-code', {
        phone: phone.trim(),
        code: code.trim(),
        pseudo: pseudo.trim(),
        email: email.trim(),
      });

      const resData = response.data?.data;
      if (resData?.access_token) {
        // إذا كانت فترة التجربة مفتوحة (activation_required === false)، الدخول مباشرةً دون طلب كود التفعيل
        if (resData.activation_required === false) {
          login(resData.access_token, resData.user, undefined, 'parent');
          setSuccessMessage(
            response.data?.message || 'تم إنشاء حسابك التجريبي بنجاح! مرحباً بك في بوابة أولياء الأمور.'
          );
          setTimeout(() => {
            navigate('/parent/dashboard');
          }, 500);
          return;
        }

        // حفظ بيانات المصادقة مؤقتاً والانتقال لخطوة كود التفعيل الممنوح من المدرسة
        setPendingAuth(resData);
        setSuccessMessage('تم التحقق بنجاح! أدخل الآن كود التفعيل الممنوح لك من إدارة المدرسة لإتمام تفعيل الحساب.');
        setStep(3);
      }
    } catch (err: any) {
      console.error('Verify code error:', err);
      setError(
        err.response?.data?.message || 'رمز التحقق غير صحيح أو انتهت صلاحيته.'
      );
    } finally {
      setLoading(false);
    }
  };

  // 3. التحقق من كود التفعيل الصادر من الإدارة (Phase 3 Requirement)
  const handleVerifyActivation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!activationCode.trim() || activationCode.trim().length < 6) {
      setError('يرجى إدخال كود التفعيل المكون من 6 أرقام كاملاً.');
      return;
    }

    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (pendingAuth?.access_token) {
        headers['Authorization'] = `Bearer ${pendingAuth.access_token}`;
      }

      const response = await api.post(
        '/parent/activation/verify',
        {
          code: activationCode.trim(),
        },
        { headers }
      );

      const data = response.data;
      if (data?.success) {
        setSuccessMessage('تهانينا! تم التحقق من رمز التفعيل وتفعيل حسابك بنجاح.');
        
        // إكمال تسجيل الدخول بالتوكن والانتقال للوحة الولي
        if (pendingAuth?.access_token) {
          login(pendingAuth.access_token, pendingAuth.user, undefined, 'parent');
          setTimeout(() => {
            navigate('/parent/dashboard');
          }, 800);
        } else {
          setTimeout(() => {
            navigate('/login');
          }, 1500);
        }
      }
    } catch (err: any) {
      console.error('Activation verify error:', err);
      const res = err.response;

      if (res?.status === 429) {
        const wait = res.data?.retry_after || 900;
        setRetryAfter(wait);
        setError(res.data?.message || 'تم تجاوز الحد الأقصى للمحاولات (5 محاولات). الحساب مقفل مؤقتاً.');
      } else if (res?.status === 422) {
        const remaining = res.data?.remaining_attempts;
        setRemainingAttempts(typeof remaining === 'number' ? remaining : null);
        setError(res.data?.message || 'كود التفعيل غير صالح أو منتهي الصلاحية.');
      } else {
        setError(res.data?.message || 'تعذر التحقق من كود التفعيل. تأكد من الاتصال وحاول مجدداً.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f5ed] p-4 font-readex" dir="rtl">
      <div className="max-w-md w-full bg-white p-7 sm:p-8 rounded-[24px] border border-black shadow-md space-y-6">
        
        {/* زر الرجوع وشريط المراحل Stepper */}
        <div className="flex items-center gap-3 border-b border-black/10 pb-4">
          <BackButton fallbackUrl="/login" forceShow={true} />
          <div className="flex-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black border border-black ${
              step >= 1 ? 'bg-black text-white' : 'bg-slate-100 text-slate-500'
            }`}>
              1
            </div>
            <span className={`text-xs font-bold ${step === 1 ? 'text-black' : 'text-slate-400'}`}>البيانات</span>
          </div>

          <div className="h-[1px] w-8 bg-black/20" />

          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black border border-black ${
              step >= 2 ? 'bg-black text-white' : 'bg-slate-100 text-slate-500'
            }`}>
              2
            </div>
            <span className={`text-xs font-bold ${step === 2 ? 'text-black' : 'text-slate-400'}`}>رمز البريد</span>
          </div>

          <div className="h-[1px] w-8 bg-black/20" />

          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black border border-black ${
              step === 3 ? 'bg-black text-white' : 'bg-slate-100 text-slate-500'
            }`}>
              3
            </div>
            <span className={`text-xs font-bold ${step === 3 ? 'text-black font-black' : 'text-slate-400'}`}>كود التفعيل</span>
          </div>
          </div>
        </div>

        {/* Header */}
        <div className="text-center">
          <div className="w-14 h-14 bg-[#f8f5ed] border border-black rounded-[20px] flex items-center justify-center mx-auto mb-3 shadow-xs">
            <span className="text-2xl">👨‍👩‍👧</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 mb-1">
            {step === 3 ? 'تفعيل حساب ولي الأمر' : 'إنشاء حساب ولي أمر'}
          </h1>
          <p className="text-xs text-slate-500 font-bold">
            مركّب العناية الخاصّ — بوابة المتابعة الرقمية للأولياء
          </p>
        </div>

        {/* تنبيه الخطأ */}
        {error && (
          <div className="p-3.5 bg-red-50 border border-black text-red-900 text-xs rounded-[16px] text-center font-bold leading-relaxed space-y-1">
            <div className="flex items-center justify-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
            {remainingAttempts !== null && remainingAttempts > 0 && (
              <p className="text-[11px] text-red-700 font-black">
                عدد المحاولات المتبقية: {remainingAttempts} من 5
              </p>
            )}
            {retryAfter !== null && (
              <p className="text-[11px] text-amber-900 font-black flex items-center justify-center gap-1 mt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>يرجى الانتظار: {formatTimer(retryAfter)}</span>
              </p>
            )}
          </div>
        )}

        {/* تنبيه النجاح */}
        {successMessage && (
          <div className="p-3.5 bg-emerald-50 border border-black text-emerald-900 text-xs rounded-[16px] text-center font-bold leading-relaxed flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* الخطوة 1: إدخال البيانات */}
        {step === 1 && (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1 text-right">
                اسم المستخدم (Pseudo)
              </label>
              <input
                type="text"
                placeholder="مثال: abou_chahd"
                value={pseudo}
                onChange={(e) => setPseudo(e.target.value)}
                className="w-full p-3 bg-white border border-black rounded-[16px] focus:ring-1 focus:ring-black outline-none text-right text-xs font-bold"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1 text-right">
                الاسم الذي ستستخدمه لتسجيل الدخول لاحقاً
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1 text-right">
                البريد الإلكتروني (Gmail)
              </label>
              <input
                type="email"
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 bg-white border border-black rounded-[16px] focus:ring-1 focus:ring-black outline-none text-left text-xs font-mono font-bold"
                dir="ltr"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1 text-right">
                سنرسل إليه رمز التحقق والتنبيهات المدرسية
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1 text-right">
                رقم الهاتف المسجل لدى المدرسة (كلمة السر)
              </label>
              <input
                type="tel"
                placeholder="مثال: 20054625"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-3 bg-white border border-black rounded-[16px] focus:ring-1 focus:ring-black outline-none text-left text-xs font-mono font-bold"
                dir="ltr"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1 text-right">
                رقم الهاتف الذي سجلته في ملف التلميذ (سيكون كلمة السر)
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || !pseudo.trim() || !email.trim() || !phone.trim()}
              className="w-full bg-black hover:opacity-90 active:scale-95 text-white border border-black rounded-full py-3 px-4 text-xs font-black transition-all cursor-pointer mt-2 disabled:opacity-50"
            >
              {loading ? 'جاري التحقق وإرسال الرمز...' : 'إرسال رمز التحقق إلى Gmail'}
            </button>
          </form>
        )}

        {/* الخطوة 2: إدخال رمز البريد */}
        {step === 2 && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            {/* بطاقة معلومات التلاميذ المكتشفين */}
            {studentNames.length > 0 && (
              <div className="p-3 bg-[#f8f5ed] border border-black rounded-[16px] text-right">
                <p className="text-xs font-black text-slate-900 mb-1">
                  🎓 تم التعرف على ملفات الأبناء:
                </p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {studentNames.map((name, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-white border border-black text-slate-800 text-[11px] rounded-full font-bold">
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5 text-right">
                رمز التحقق المرسل عبر البريد الإلكتروني
              </label>
              <input
                type="text"
                placeholder="• • • • • •"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full p-3 bg-white border border-black rounded-[16px] focus:ring-1 focus:ring-black outline-none text-center font-mono text-2xl tracking-widest font-black text-slate-900"
                dir="ltr"
                autoFocus
                required
              />
              <p className="text-[11px] text-slate-400 mt-1 text-center">
                أدخل الرمز الذي تم إرساله إلى {email}
              </p>
            </div>

            {/* مساعد رمز التطوير */}
            {devCode && (
              <div className="p-2.5 bg-amber-50 border border-black rounded-[12px] text-center">
                <span className="text-xs text-amber-900 font-bold">رمز البريد للتجربة: <strong>{devCode}</strong></span>
                <button
                  type="button"
                  onClick={() => setCode(devCode)}
                  className="mr-2 text-xs text-black font-black underline cursor-pointer"
                >
                  [تعبئة تلقائياً]
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || code.length < 6}
              className="w-full bg-black hover:opacity-90 active:scale-95 text-white border border-black rounded-full py-3 px-4 text-xs font-black transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? 'جاري التحقق...' : 'تأكيد الرمز والمتابعة'}
            </button>

            <button
              type="button"
              onClick={() => { setStep(1); setError(''); }}
              className="w-full text-xs text-slate-500 hover:text-black text-center block pt-1 cursor-pointer font-bold"
            >
              ← تعديل البيانات أو رقم الهاتف
            </button>
          </form>
        )}

        {/* الخطوة 3: إدخال كود التفعيل الممنوح من إدارة المدرسة (Phase 3) */}
        {step === 3 && (
          <form onSubmit={handleVerifyActivation} className="space-y-4">
            <div className="p-4 bg-[#f8f5ed] border border-black rounded-[20px] text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-white border border-black flex items-center justify-center mx-auto text-black">
                <KeyRound className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <h2 className="text-sm font-black text-slate-900">
                أدخل كود التفعيل الممنوح من إدارة المدرسة
              </h2>
              <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                تحصل على هذا الكود المكوّن من 6 أرقام مباشرة من إدارة مركّب العناية لتفعيل حسابك وتأمين جهازك.
              </p>
            </div>

            <div>
              <label className="block text-xs font-black text-slate-900 mb-1.5 text-center">
                كود التفعيل (6 أرقام)
              </label>
              <input
                type="text"
                placeholder="• • • • • •"
                maxLength={6}
                value={activationCode}
                disabled={retryAfter !== null}
                onChange={(e) => setActivationCode(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full p-3.5 bg-white border-2 border-black rounded-[18px] focus:ring-2 focus:ring-black outline-none text-center font-mono text-3xl tracking-widest font-black text-slate-900 disabled:bg-neutral-100 disabled:cursor-not-allowed"
                dir="ltr"
                autoFocus
                required
              />
              <p className="text-[10px] text-slate-400 mt-1.5 text-center font-bold">
                الصلاحية محددة بـ 15 دقيقة بعد إصداره من الإدارة
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || activationCode.length < 6 || retryAfter !== null}
              className="w-full bg-black hover:opacity-90 active:scale-95 text-white border border-black rounded-full py-3 px-4 text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              {loading ? 'جاري التحقق وتفعيل الحساب...' : 'تأكيد كود التفعيل والدخول'}
            </button>

            <div className="pt-2 text-center">
              <p className="text-[11px] text-slate-500 font-bold">
                لم تستلم كود التفعيل؟ تواصل مع إدارة المدرسة للحصول على كود تفعيل فوري.
              </p>
            </div>
          </form>
        )}

        {/* رابط الدخول لمن يملك حساباً مسبقاً */}
        <div className="pt-4 border-t border-black/10 text-center">
          <p className="text-xs text-slate-600 font-bold">
            لديك حساب مفعّل مسبقاً؟{' '}
            <Link to="/login" className="text-black font-black underline hover:opacity-80">
              تسجيل الدخول هنا
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}
