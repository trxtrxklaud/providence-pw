import React, { useState } from 'react';
import BackButton from '@/components/layout/BackButton';
import {
  User,
  Phone,
  Mail,
  ShieldCheck,
  BadgeCheck,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatPhone } from '@/utils/formatters';
import { ROLE_LABELS } from '@/utils/constants';
import { parentAPI } from '../services/parentApi';

/** تغيير كلمة المرور من الإعدادات */
const ChangePasswordCard: React.FC = () => {
  const { user } = useAuthStore();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  const MIN = 6;
  const mismatch = confirm.length > 0 && confirm !== next;
  const valid = next.length >= MIN && next === confirm;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(false);
    setLoading(true);
    try {
      // لا نجاح إلا من استجابة الخادم — POST /mobile/parent/change-password
      await parentAPI.changePassword({
        current_password: current,
        new_password: next,
      });
      setOk(true);
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'تعذر تغيير كلمة المرور. تأكد من صحة كلمة المرور الحالية وحاول مرة أخرى.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <h2 className="text-sm font-black text-slate-900 mb-1 flex items-center gap-1.5">
        <KeyRound className="w-4 h-4 text-purple-600" />
        الأمان — كلمة المرور
      </h2>
      <p className="text-[11px] text-slate-400 mb-4">
        {user?.role?.name
          ? 'غيّر كلمة مرورك لتدخل بها في المرات القادمة.'
          : 'أنشئ كلمة مرور جديدة لتدخل بها في المرات القادمة.'}
      </p>

      {ok && (
        <p className="mb-3 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" /> تم تغيير كلمة المرور بنجاح
        </p>
      )}

      <form onSubmit={submit} className="space-y-3">
        {/* الحالية */}
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">كلمة المرور الحالية (إن وُجدت)</label>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type={show ? 'text' : 'password'}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="w-full pr-10 py-2.5 rounded-xl border-2 border-slate-200 focus:border-purple-400 outline-none font-bold text-sm"
              placeholder="••••••"
            />
          </div>
        </div>

        {/* الجديدة */}
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">كلمة المرور الجديدة (6 أحرف على الأقل)</label>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type={show ? 'text' : 'password'}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className="w-full pr-10 pl-10 py-2.5 rounded-xl border-2 border-slate-200 focus:border-purple-400 outline-none font-bold text-sm"
              placeholder="••••••"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* التأكيد */}
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">تأكيد كلمة المرور</label>
          <input
            type={show ? 'text' : 'password'}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={`w-full py-2.5 rounded-xl border-2 outline-none font-bold text-sm ${
              mismatch
                ? 'border-rose-300'
                : 'border-slate-200 focus:border-purple-400'
            }`}
            placeholder="••••••"
          />
          {mismatch && <p className="text-[11px] text-rose-500 font-bold mt-1">✗ غير متطابقة</p>}
        </div>

        {error && (
          <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !valid}
          className="slush-btn w-full disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> جارٍ الحفظ…
            </>
          ) : (
            '🔑 حفظ كلمة المرور الجديدة'
          )}
        </button>
      </form>
    </Card>
  );
};

/** المل الشخصي — موحّد لكل الأدوار (بيانات من الجلسة الحالية). */
const ProfilePage: React.FC = () => {
  const { user, profile } = useAuthStore();

  const displayName = profile?.name || (user ? `${user.first_name} ${user.last_name}` : 'مستخدم');
  const phone = profile?.phone ?? user?.phone ?? null;
  const email = profile?.email ?? user?.email ?? null;
  const roleLabel = ROLE_LABELS[user?.role?.name ?? ''] ?? user?.role?.name ?? '—';
  const permissions = user?.effective_permissions ?? [];

  return (
    <div className="max-w-2xl mx-auto space-y-6" dir="rtl">
      <header className="flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">الملف الشخصي</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">بيانات حسابك وصلاحياتك الفعلية</p>
        </div>
      </header>

      <Card>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-black text-white border border-black flex items-center justify-center font-black text-2xl shrink-0">
            {displayName.trim().charAt(0) || '؟'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-lg font-black text-slate-900 truncate">{displayName}</p>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="orange">{roleLabel}</Badge>
              {user?.is_active && (
                <Badge variant="success">
                  <BadgeCheck className="w-3 h-3" />
                  حساب معّل
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <InfoRow icon={<Phone className="w-4 h-4" />} label="رقم الهاتف" value={formatPhone(phone)} />
          {email && <InfoRow icon={<Mail className="w-4 h-4" />} label="البريد الإلكتروني" value={email} />}
          {user?.username && (
            <InfoRow icon={<User className="w-4 h-4" />} label="اسم المستخدم" value={user.username} />
          )}
        </div>
      </Card>

      {permissions.length > 0 && (
        <Card>
          <h2 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-orange-500" />
            صلاحياتك ({permissions.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {permissions.map((p) => (
              <span
                key={p}
                dir="ltr"
                className="text-[10px] font-bold font-mono bg-slate-100 text-slate-600 rounded-lg px-2.5 py-1"
              >
                {p}
              </span>
            ))}
          </div>
        </Card>
      )}

      {/* الأمان — تغيير / إنشاء كلمة المرور */}
      <ChangePasswordCard />

      <p className="text-xs text-slate-400 leading-relaxed text-center">
        هذه الصلاحيات هي المصدر — ما لا تراه هنا لا تستطيع الوصول إليه ي التطبيق أو المنصة.
      </p>
    </div>
  );
};

const InfoRow: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="flex items-center gap-3 text-sm">
    <span className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 flex items-center justify-center shrink-0">
      {icon}
    </span>
    <span className="text-slate-500 font-bold text-xs">{label}:</span>
    <span className="text-slate-800 font-bold truncate">{value}</span>
  </div>
);

export default ProfilePage;
