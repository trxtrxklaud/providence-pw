import React, { useEffect, useState, useRef } from 'react';
import {
  Key,
  ShieldCheck,
  Clock,
  Copy,
  Check,
  Ban,
  RefreshCw,
  AlertTriangle,
  History,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import Unauthorized from '@/screens/Unauthorized';
import activationService, {
  type ActivationCodeItem,
  type ActivationAuditLogItem,
  type GenerateCodeResponse,
} from '@/services/activationService';

export default function ActivationManagementPage() {
  const { user, activeRole, hasPermission, isPrimaryAdmin, isViewOnly } = useAuthStore();
  const roleName = activeRole || (typeof user?.role === 'string' ? user.role : user?.role?.name || '');
  const primaryAdmin = isPrimaryAdmin();
  const viewOnly = isViewOnly();
  const canViewCodes = primaryAdmin || hasPermission('manage_parent_codes');
  const canWriteCodes = primaryAdmin || (hasPermission('manage_parent_codes') && !viewOnly);
  const canViewLogs = primaryAdmin || hasPermission('manage_parent_codes') || hasPermission('view_activity_log');
  const isAdmin = ['admin', 'super-admin'].includes(roleName) || (hasPermission && hasPermission('manage_users'));
  const isAuthorized = isAdmin && (canViewCodes || canViewLogs);

  // Active view tab
  const [activeTab, setActiveTab] = useState<'codes' | 'logs'>(canViewCodes ? 'codes' : 'logs');

  // Generation form states
  const [mode, setMode] = useState<'manual' | 'rotating'>('manual');
  const [groupId, setGroupId] = useState<string>('');
  const [expiryMinutes, setExpiryMinutes] = useState<number>(15);
  const [generating, setGenerating] = useState(false);

  // Freshly generated code (ephemeral - NEVER stored in localStorage or persistent state)
  const [generatedCode, setGeneratedCode] = useState<GenerateCodeResponse | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // List states
  const [codes, setCodes] = useState<ActivationCodeItem[]>([]);
  const [codesPage, setCodesPage] = useState(1);
  const [codesTotalPages, setCodesTotalPages] = useState(1);
  const [loadingCodes, setLoadingCodes] = useState(false);

  // Logs states
  const [logs, setLogs] = useState<ActivationAuditLogItem[]>([]);
  const [logsPage, setLogsPage] = useState(1);
  const [logsTotalPages, setLogsTotalPages] = useState(1);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // General notification / error
  const [actionError, setActionError] = useState<string>('');
  const [actionSuccess, setActionSuccess] = useState<string>('');

  // Fetch codes
  const loadCodes = async (page = 1) => {
    setLoadingCodes(true);
    setActionError('');
    try {
      const res = await activationService.getCodes(page);
      setCodes(res.data || []);
      setCodesPage(res.current_page || 1);
      setCodesTotalPages(res.last_page || 1);
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر تحميل قائمة الأكواد.');
    } finally {
      setLoadingCodes(false);
    }
  };

  // Fetch logs
  const loadLogs = async (page = 1) => {
    setLoadingLogs(true);
    setActionError('');
    try {
      const res = await activationService.getLogs(page);
      setLogs(res.data || []);
      setLogsPage(res.current_page || 1);
      setLogsTotalPages(res.last_page || 1);
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر تحميل سجل العمليات.');
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (!isAuthorized) return;
    if (canViewCodes) {
      loadCodes(1);
    }
    if (canViewLogs) {
      loadLogs(1);
    }
  }, [isAuthorized, canViewCodes, canViewLogs]);

  // Countdown timer for freshly generated code
  useEffect(() => {
    if (!generatedCode?.expires_at) return;

    const expiresTime = new Date(generatedCode.expires_at).getTime();
    const updateCountdown = () => {
      const diff = Math.max(0, Math.floor((expiresTime - Date.now()) / 1000));
      setSecondsRemaining(diff);
      if (diff <= 0 && timerRef.current) {
        clearInterval(timerRef.current);
      }
    };

    updateCountdown();
    timerRef.current = setInterval(updateCountdown, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [generatedCode]);

  // If not authorized, block rendering after all hooks have run
  if (!isAuthorized) {
    return <Unauthorized />;
  }

  // Handle Generate
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setActionError('');
    setActionSuccess('');

    try {
      const res = await activationService.generateCode({
        mode,
        group_id: groupId ? parseInt(groupId, 10) : null,
        expires_in_minutes: expiryMinutes,
      });

      setGeneratedCode(res);
      setCopied(false);
      setActionSuccess('تم إنشاء رمز التفعيل بنجاح. احتفظ به الآن فلن يظهر مجدداً.');
      loadCodes(1);
      loadLogs(1);
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل توليد رمز التفعيل.');
    } finally {
      setGenerating(false);
    }
  };

  // Handle Copy
  const handleCopy = () => {
    if (!generatedCode?.code) return;
    navigator.clipboard.writeText(generatedCode.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Handle Revoke
  const handleRevoke = async (id: number) => {
    if (!window.confirm('هل أنت متأكد من إلغاء هذا الكود فورياً؟ لن يتمكن الولي من استخدامه بعد ذلك.')) {
      return;
    }

    setActionError('');
    setActionSuccess('');
    try {
      await activationService.revokeCode(id);
      setActionSuccess('تم إلغاء الكود فورياً بنجاح.');
      if (generatedCode?.id === id) {
        setGeneratedCode(null);
      }
      loadCodes(codesPage);
      loadLogs(1);
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر إلغاء الكود.');
    }
  };

  // Format seconds into MM:SS
  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Format date helper
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('ar-TN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black border border-black bg-emerald-100 text-emerald-900">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            نشط
          </span>
        );
      case 'used':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black border border-black bg-blue-100 text-blue-900">
            <CheckCircle2 className="w-3 h-3 text-blue-700" />
            مستخدم
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black border border-black bg-neutral-100 text-neutral-700">
            <Clock className="w-3 h-3 text-neutral-500" />
            منتهي
          </span>
        );
      case 'revoked':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black border border-black bg-red-100 text-red-900">
            <Ban className="w-3 h-3 text-red-700" />
            ملغى
          </span>
        );
      default:
        return <span className="text-xs text-neutral-600">{status}</span>;
    }
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'generated':
        return <span className="px-2 py-0.5 bg-emerald-100 text-emerald-900 border border-black rounded-full text-[11px] font-black">توليد</span>;
      case 'used':
        return <span className="px-2 py-0.5 bg-blue-100 text-blue-900 border border-black rounded-full text-[11px] font-black">تفعيل ناجح</span>;
      case 'failed':
        return <span className="px-2 py-0.5 bg-red-100 text-red-900 border border-black rounded-full text-[11px] font-black">محاولة فاشلة</span>;
      case 'revoked':
        return <span className="px-2 py-0.5 bg-amber-100 text-amber-900 border border-black rounded-full text-[11px] font-black">إلغاء</span>;
      default:
        return <span className="text-xs">{action}</span>;
    }
  };

  return (
    <div className="space-y-6" dir="rtl" style={{ fontFamily: 'IBM Plex Sans Arabic, sans-serif' }}>
      {/* رأس الصفحة */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#f8f5ed] border border-black flex items-center justify-center text-black">
              <Key className="w-5 h-5" strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-black text-slate-900">إدارة التفعيل والأجهزة</h1>
            <span className="px-2.5 py-0.5 bg-white text-black border border-black text-[11px] font-black rounded-full">
              الأولياء
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            التحكم المركزي في أكواد تفعيل حسابات أولياء الأمور وحصانة الأجهزة المرتبطة
          </p>
        </div>

        {/* أزرار التبديل بين التبويبات */}
        <div className="flex items-center gap-2 bg-[#f8f5ed] p-1.5 rounded-[24px] border border-black">
          {canViewCodes && (
            <button
              onClick={() => setActiveTab('codes')}
              className={`px-4 py-1.5 rounded-[20px] text-xs font-black border transition-all ${
                activeTab === 'codes'
                  ? 'bg-black text-white border-black shadow-xs'
                  : 'bg-transparent text-slate-700 border-transparent hover:bg-white/60'
              }`}
            >
              🔑 الأكواد والتوليد
            </button>
          )}
          {canViewLogs && (
            <button
              onClick={() => setActiveTab('logs')}
              className={`px-4 py-1.5 rounded-[20px] text-xs font-black border transition-all ${
                activeTab === 'logs'
                  ? 'bg-black text-white border-black shadow-xs'
                  : 'bg-transparent text-slate-700 border-transparent hover:bg-white/60'
              }`}
            >
              📜 سجل العمليات والتدقيق
            </button>
          )}
        </div>
      </header>

      {/* التنبيهات العامة */}
      {actionError && (
        <div className="p-3.5 bg-red-50 border border-black rounded-[20px] text-red-800 text-xs font-bold flex items-center gap-2">
          <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-black rounded-[20px] text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* تبويب الأكواد والتوليد */}
      {activeTab === 'codes' && canViewCodes && (
        <div className="space-y-6">
          {/* قسم توليد الكود */}
          {canWriteCodes && (
            <div className="bg-[#f8f5ed] border border-black rounded-[24px] p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-black" strokeWidth={2.5} />
                  <h2 className="font-black text-slate-900 text-base">توليد رمز تفعيل جديد لولي أمر</h2>
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  مشفر بـ HMAC-SHA256
                </span>
              </div>

              <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                {/* نوع الرمز */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    نوع الكود
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'manual' | 'rotating')}
                    className="w-full bg-white border border-black rounded-[16px] px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:ring-1 focus:ring-black"
                  >
                    <option value="manual">يدوي (Manual 6-Digit)</option>
                    <option value="rotating">دوّار (Rotating HMAC)</option>
                  </select>
                </div>

                {/* مدة الصلاحية */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    مدة الصلاحية
                  </label>
                  <select
                    value={expiryMinutes}
                    onChange={(e) => setExpiryMinutes(parseInt(e.target.value, 10))}
                    className="w-full bg-white border border-black rounded-[16px] px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:ring-1 focus:ring-black"
                  >
                    <option value={10}>10 دقائق</option>
                    <option value={15}>15 دقيقة (الموصى به)</option>
                    <option value={30}>30 دقيقة</option>
                    <option value={60}>ساعة واحدة</option>
                  </select>
                </div>

                {/* المجموعة (اختياري) */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    معرّف الفوج / المجموعة <span className="text-[10px] text-slate-400">(اختياري)</span>
                  </label>
                  <input
                    type="number"
                    placeholder="الكل (فارغ)"
                    value={groupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    className="w-full bg-white border border-black rounded-[16px] px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:ring-1 focus:ring-black placeholder:text-slate-400"
                  />
                </div>

                {/* زر التوليد */}
                <div>
                  <button
                    type="submit"
                    disabled={generating}
                    className="w-full bg-black hover:opacity-90 active:scale-95 text-white border border-black rounded-[16px] py-2 px-4 text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Key className="w-3.5 h-3.5" strokeWidth={3} />
                    {generating ? 'جاري التوليد...' : 'توليد الكود الآن'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* الكود المُولَّد حديثاً (يظهر لمرة واحدة فقط) */}
          {generatedCode && (
            <div className="bg-white border-2 border-black rounded-[24px] p-6 space-y-4 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-black" />

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-xs font-extrabold">
                    تنبيه أمني: هذا الرمز لن يظهر مرة أخرى بمجرد إغلاق هذه البطاقة أو تحديث الصفحة!
                  </span>
                </div>

                {/* العداد التنازلي */}
                <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-black rounded-full text-xs font-black text-amber-900 self-start sm:self-auto">
                  <Clock className="w-3.5 h-3.5" />
                  <span>الصلاحية المتبقية:</span>
                  <span className="font-mono text-sm tracking-wider" dir="ltr">
                    {formatTimer(secondsRemaining)}
                  </span>
                </div>
              </div>

              {/* عرض الكود الصريح */}
              <div className="p-6 bg-[#f8f5ed] border border-black rounded-[20px] text-center space-y-2">
                <p className="text-xs font-bold text-slate-500">كود التفعيل الصريح الممنوح للولي:</p>
                <div className="font-mono font-black text-4xl sm:text-5xl tracking-widest text-black select-all" dir="ltr">
                  {generatedCode.code.slice(0, 3)} {generatedCode.code.slice(3)}
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  {generatedCode.mode === 'rotating' ? 'كود دوّار بنظام النافذة الزمنية (HMAC)' : 'كود يدوي مخصص للاستخدام لمرة واحدة فقط'}
                </p>
              </div>

              {/* أزرار التحكم بالكود */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 bg-black text-white hover:opacity-90 active:scale-95 border border-black px-4 py-2 rounded-full text-xs font-black transition-all cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'تم نسخ الكود!' : 'نسخ الكود'}
                  </button>

                  <button
                    onClick={() => handleRevoke(generatedCode.id)}
                    className="flex items-center gap-1.5 bg-red-100 text-red-900 hover:bg-red-200 active:scale-95 border border-black px-4 py-2 rounded-full text-xs font-black transition-all cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    إلغاء فوري لهذا الكود
                  </button>
                </div>

                <button
                  onClick={() => setGeneratedCode(null)}
                  className="text-xs font-extrabold text-slate-600 hover:text-black border border-black/40 hover:border-black px-3 py-1.5 rounded-full transition-all cursor-pointer"
                >
                  إخفاء وتفريغ من الشاشة ✕
                </button>
              </div>
            </div>
          )}

          {/* قائمة الأكواد الصادرة */}
          <div className="bg-white border border-black rounded-[24px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-black text-slate-900 text-base">الأكواد الصادرة ومتابعة حالتها</h3>
                <span className="text-xs bg-slate-100 text-slate-800 font-extrabold px-2.5 py-0.5 rounded-full border border-black/30">
                  {codes.length} كود
                </span>
              </div>
              <button
                onClick={() => loadCodes(codesPage)}
                disabled={loadingCodes}
                className="flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-black cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingCodes ? 'animate-spin' : ''}`} />
                تحديث
              </button>
            </div>

            {loadingCodes ? (
              <div className="p-8 text-center text-xs text-slate-500">جاري تحميل الأكواد...</div>
            ) : codes.length === 0 ? (
              <div className="p-8 text-center bg-[#f8f5ed] border border-black rounded-[20px] text-xs font-bold text-slate-600">
                لا توجد أكواد صادرة بعد. اضغط على "توليد الكود الآن" لإنشاء أول كود.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-black text-slate-600 font-black">
                      <th className="py-2.5 px-3">المعرف</th>
                      <th className="py-2.5 px-3">النوع</th>
                      <th className="py-2.5 px-3">الحالة</th>
                      <th className="py-2.5 px-3">المحاولات</th>
                      <th className="py-2.5 px-3">الإنشاء</th>
                      <th className="py-2.5 px-3">الانتهاء</th>
                      <th className="py-2.5 px-3">المنشئ</th>
                      <th className="py-2.5 px-3 text-center">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {codes.map((item) => (
                      <tr key={item.id} className="hover:bg-[#f8f5ed]/50 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold">#{item.id}</td>
                        <td className="py-3 px-3 font-bold">
                          {item.mode === 'rotating' ? 'دوّار (HMAC)' : 'يدوي'}
                        </td>
                        <td className="py-3 px-3">{getStatusBadge(item.status)}</td>
                        <td className="py-3 px-3 font-mono">
                          <span className={item.attempts >= 5 ? 'text-red-600 font-bold' : ''}>
                            {item.attempts} / 5
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-600">{formatDate(item.created_at)}</td>
                        <td className="py-3 px-3 text-slate-600">{formatDate(item.expires_at)}</td>
                        <td className="py-3 px-3 text-slate-600">
                          {(item as any).actor_name || (item.creator ? `${item.creator.first_name} ${item.creator.last_name}` : 'الإدارة')}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {item.status === 'active' && canWriteCodes ? (
                            <button
                              onClick={() => handleRevoke(item.id)}
                              className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-800 border border-black rounded-full text-[11px] font-black transition-colors cursor-pointer"
                            >
                              إلغاء فوري
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {codesTotalPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  disabled={codesPage <= 1}
                  onClick={() => loadCodes(codesPage - 1)}
                  className="px-3 py-1 bg-[#f8f5ed] border border-black rounded-full text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  السابق
                </button>
                <span className="text-xs font-bold text-slate-600">
                  صفحة {codesPage} من {codesTotalPages}
                </span>
                <button
                  disabled={codesPage >= codesTotalPages}
                  onClick={() => loadCodes(codesPage + 1)}
                  className="px-3 py-1 bg-[#f8f5ed] border border-black rounded-full text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  التالي
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* تبويب سجل العمليات والتدقيق */}
      {activeTab === 'logs' && (
        <div className="bg-white border border-black rounded-[24px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-black" strokeWidth={2.5} />
              <h3 className="font-black text-slate-900 text-base">سجل تدقيق عمليات تفعيل الأولياء</h3>
            </div>
            <button
              onClick={() => loadLogs(logsPage)}
              disabled={loadingLogs}
              className="flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-black cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
              تحديث
            </button>
          </div>

          {loadingLogs ? (
            <div className="p-8 text-center text-xs text-slate-500">جاري تحميل سجل التدقيق...</div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center bg-[#f8f5ed] border border-black rounded-[20px] text-xs font-bold text-slate-600">
              لا توجد عمليات مسجلة حتى الآن.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-black text-slate-600 font-black">
                    <th className="py-2.5 px-3">المعرف</th>
                    <th className="py-2.5 px-3">العملية</th>
                    <th className="py-2.5 px-3">معرّف الكود</th>
                    <th className="py-2.5 px-3">المنفّذ</th>
                    <th className="py-2.5 px-3">عنوان IP</th>
                    <th className="py-2.5 px-3">التفاصيل والسبب</th>
                    <th className="py-2.5 px-3">التوقيت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#f8f5ed]/50 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold">#{log.id}</td>
                      <td className="py-3 px-3">{getActionBadge(log.action)}</td>
                      <td className="py-3 px-3 font-mono">
                        {log.code_id ? `#${log.code_id}` : '—'}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-800">
                        {log.actor ? `${log.actor.first_name} ${log.actor.last_name}` : 'غير مصادق / ولي'}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500" dir="ltr">
                        {log.ip || '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {log.details ? (
                          <span className="font-mono text-[11px] bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                            {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{formatDate(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {logsTotalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                disabled={logsPage <= 1}
                onClick={() => loadLogs(logsPage - 1)}
                className="px-3 py-1 bg-[#f8f5ed] border border-black rounded-full text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                السابق
              </button>
              <span className="text-xs font-bold text-slate-600">
                صفحة {logsPage} من {logsTotalPages}
              </span>
              <button
                disabled={logsPage >= logsTotalPages}
                onClick={() => loadLogs(logsPage + 1)}
                className="px-3 py-1 bg-[#f8f5ed] border border-black rounded-full text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                التالي
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
