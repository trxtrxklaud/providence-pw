import { useCallback, useEffect, useState } from 'react';
import adminService, {
  type MobileAdminActivityActor,
  type MobileAdminActivityLogItem,
} from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import Unauthorized from '@/screens/Unauthorized';
import {
  History,
  Search,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Calendar,
  Filter,
} from 'lucide-react';

const ACTION_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'جميع الإجراءات' },
  { value: 'team.member_created', label: 'إضافة عضو إداري فرعي' },
  { value: 'team.member_updated', label: 'تعديل صلاحيات/بيانات عضو' },
  { value: 'team.member_status_toggled', label: 'إيقاف / إعادة تفعيل عضو' },
  { value: 'team.member_password_reset', label: 'إعادة تعيين كلمة سر مؤقتة' },
  { value: 'team.member_deleted', label: 'حذف عضو إداري فرعي' },
  { value: 'team.password_changed', label: 'تغيير كلمة السر المؤقتة' },
  { value: 'announcement.sent', label: 'نشر إعلان / إشعار عام' },
  { value: 'message.replied', label: 'الرد على رسالة ولي أمر' },
  { value: 'message.deleted', label: 'حذف رسالة من الصندوق' },
  { value: 'activation_code.generated', label: 'توليد رمز تفعيل لولي أمر' },
  { value: 'activation_code.revoked', label: 'إلغاء رمز تفعيل ولي أمر' },
];

export default function AdminActivityLogPage() {
  const { isPrimaryAdmin, hasPermission } = useAuthStore();
  const canView = isPrimaryAdmin() || hasPermission('view_activity_log');

  const [items, setItems] = useState<MobileAdminActivityLogItem[]>([]);
  const [actors, setActors] = useState<MobileAdminActivityActor[]>([]);
  const [retentionMonths, setRetentionMonths] = useState<number>(12);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState<number>(1);
  const [lastPage, setLastPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);

  const [search, setSearch] = useState<string>('');
  const [actorName, setActorName] = useState<string>('');
  const [actionKey, setActionKey] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const loadLogs = useCallback(
    async (targetPage = 1) => {
      if (!canView) return;
      setLoading(true);
      setError(null);
      try {
        const res = await adminService.getActivityLogs({
          page: targetPage,
          per_page: 30,
          search: search.trim() || undefined,
          actor_name: actorName || undefined,
          action_key: actionKey || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        });
        setItems(res.data?.data ?? []);
        setActors(res.actors ?? []);
        setRetentionMonths(res.retention_months ?? 12);
        setPage(res.data?.current_page ?? 1);
        setLastPage(res.data?.last_page ?? 1);
        setTotal(res.data?.total ?? 0);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'تعذر تحميل سجل النشاط.');
      } finally {
        setLoading(false);
      }
    },
    [canView, search, actorName, actionKey, dateFrom, dateTo],
  );

  useEffect(() => {
    void loadLogs(1);
  }, [loadLogs]);

  if (!canView) {
    return <Unauthorized />;
  }

  return (
    <div className="space-y-5" dir="rtl">
      {/* رأس الصفحة */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <History className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-black text-slate-900 dark:text-white">
                سجل النشاط الإداري
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                للقراءة فقط
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              توثيق الإجراءات الحساسة بتوقيت تونس (Africa/Tunis) — الحفظ لمدة {retentionMonths} شهراً دون تسجيل كلمات السر أو الرموز السرية
            </p>
          </div>
        </div>

        <button
          onClick={() => void loadLogs(page)}
          disabled={loading}
          className="px-4 py-2 rounded-2xl bg-[#0e0e16] text-amber-400 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث السجل</span>
        </button>
      </div>

      {/* شريط البحث والتصفية */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* بحث نصي */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالعضو أو الإجراء أو الهدف..."
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 pr-9 pl-3 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {/* تصفية حسب العضو */}
          <div className="relative">
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            <select
              value={actorName}
              onChange={(e) => setActorName(e.target.value)}
              aria-label="تصفية حسب العضو"
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 pr-8 pl-3 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="">جميع الأعضاء ({actors.length})</option>
              {actors.map((a) => (
                <option key={`${a.actor_type}-${a.actor_name}`} value={a.actor_name}>
                  {a.actor_name} {a.actor_role_label ? `— ${a.actor_role_label}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* تصفية حسب نوع الإجراء */}
          <div>
            <select
              value={actionKey}
              onChange={(e) => setActionKey(e.target.value)}
              aria-label="تصفية حسب الإجراء"
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 px-3 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* تصفية حسب التاريخ */}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="من تاريخ"
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 px-2.5 text-[11px] font-bold text-slate-800 dark:text-slate-100"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="إلى تاريخ"
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 px-2.5 text-[11px] font-bold text-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
          <span>
            إجمالي السجلات المطابقة: <strong className="text-slate-900 dark:text-white">{total}</strong>
          </span>
          {(search || actorName || actionKey || dateFrom || dateTo) && (
            <button
              onClick={() => {
                setSearch('');
                setActorName('');
                setActionKey('');
                setDateFrom('');
                setDateTo('');
              }}
              className="text-amber-700 dark:text-amber-400 font-extrabold hover:underline cursor-pointer"
            >
              إعادة ضبط التصفية ✕
            </button>
          )}
        </div>
      </div>

      {/* رسائل الخطأ */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
          {error}
        </div>
      )}

      {/* جدول سجل النشاط */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs font-bold text-slate-400">
            جارٍ تحميل سجل النشاط...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-xs font-bold text-slate-400">
            لا توجد سجلات نشاط مطابقة لمعايير البحث الحالية.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 font-black border-b border-slate-100 dark:border-slate-700">
                <tr>
                  <th className="p-3.5">من (العضو المنفّذ)</th>
                  <th className="p-3.5">ماذا (الإجراء)</th>
                  <th className="p-3.5">على من / ماذا</th>
                  <th className="p-3.5">متى (Africa/Tunis)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {items.map((log) => {
                  const isPrimary = log.actor_type === 'primary_admin';
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                              isPrimary
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-indigo-50 text-indigo-700'
                            }`}
                          >
                            {isPrimary ? <ShieldCheck className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          </span>
                          <div>
                            <div className="font-black text-slate-900 dark:text-white">
                              {log.actor_name}
                            </div>
                            <div className="text-[10px] text-slate-500 font-semibold">
                              {log.actor_role_label || (isPrimary ? 'المدير الرئيسي' : 'عضو فرعي')}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <span className="font-extrabold text-slate-800 dark:text-slate-100 block">
                          {log.action_label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {log.action_key}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {log.target_label || '—'}
                        </span>
                      </td>

                      <td className="p-3.5 font-mono text-slate-600 dark:text-slate-300" dir="ltr">
                        <span className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-xl text-[11px] font-bold">
                          <Calendar className="w-3 h-3 text-amber-600" />
                          {log.occurred_at_tunis}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* الترقيم */}
        {lastPage > 1 && (
          <div className="p-3.5 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
            <button
              disabled={page <= 1}
              onClick={() => void loadLogs(page - 1)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              السابق
            </button>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              صفحة {page} من {lastPage}
            </span>
            <button
              disabled={page >= lastPage}
              onClick={() => void loadLogs(page + 1)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              التالي
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
