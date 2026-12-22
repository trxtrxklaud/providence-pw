import { Suspense, useEffect, useState } from 'react';
import { useNavigate, Outlet, NavLink, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { requestSafeLogout } from '../lib/logoutGuard';
import { isDarkMode, setDarkMode } from '../lib/theme';
import { BRAND } from '../brand';
import BackButton from '../components/layout/BackButton';
import { OfflineBanner } from '../components/ui/OfflineBanner';
import { RouteFallback } from '../App';
import AdminForcePasswordModal from '../components/auth/AdminForcePasswordModal';
import apiClient from '../services/api';
import {
  Home,
  Calendar,
  MessageSquare,
  User,
  Bell,
  LogOut,
  Moon,
  Sun,
  ShieldCheck,
} from 'lucide-react';

const ADMIN_PILLS: Array<{
  to: string;
  label: string;
  end?: boolean;
  primaryOnly?: boolean;
  permission?: string | string[];
}> = [
  { to: '/admin', label: 'اللوحة', end: true },
  { to: '/admin/team', label: 'فريق الإدارة', primaryOnly: true },
  { to: '/admin/activity-log', label: 'سجل النشاط', permission: 'view_activity_log' },
  {
    to: '/admin/mock-exams',
    label: 'التجريبيات ونتائجها',
    permission: ['manage_mock_exams', 'view_mock_exam_statistics'],
  },
  { to: '/admin/teachers', label: 'المعلمون', permission: 'view_parents_students' },
  {
    to: '/admin/grades',
    label: 'مراجعة الأعداد',
    permission: [
      'view_parents_students',
      'review_grades',
      'edit_grades',
      'cancel_grades',
      'delete_grades',
      'view_only',
    ],
  },
  { to: '/admin/sections', label: 'الأقسام', permission: 'view_parents_students' },
  { to: '/admin/attendance', label: 'الحضور والغياب', permission: 'manage_attendance' },
  { to: '/admin/timetable', label: 'الجداول', permission: 'manage_calendar' },
  { to: '/admin/unpaid', label: 'غير الخالصين', permission: 'view_financial_summary' },
  { to: '/admin/activation', label: 'إدارة التفعيل', permission: ['manage_parent_codes', 'view_activity_log'] },
  { to: '/admin/parent-payments', label: 'توثيق التفعيل والسداد', permission: ['manage_parent_codes', 'view_financial_summary'] },
  { to: '/admin/students', label: 'التلاميذ', permission: 'view_parents_students' },
  { to: '/admin/studio', label: 'الاستوديو', primaryOnly: true },
  { to: '/admin/manage', label: 'إدارة', permission: 'manage_announcements' },
  { to: '/admin/users', label: 'المستخدمون', primaryOnly: true },
  { to: '/admin/school-files', label: 'قصص وتمارين PDF' },
  { to: '/admin/report-cards', label: 'نتائج التلاميذ' },
  { to: '/admin/resources', label: 'الموارد والتمارين', permission: 'manage_content' },
];

export default function AdminLayout() {
  const { user, updateUser, hasPermission, isPrimaryAdmin } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [dark, setDark] = useState(() => isDarkMode());
  const [forcePasswordModal, setForcePasswordModal] = useState(false);
  const [revokedBanner, setRevokedBanner] = useState<string | null>(null);

  useEffect(() => {
    setRevokedBanner(null);
  }, [location.pathname]);

  // Sync live user permissions & status on mount (and via cache) instead of repeating on every navigation
  useEffect(() => {
    let active = true;
    apiClient
      .get('/user')
      .then((res) => {
        if (!active || !res.data) return;
        updateUser(res.data);
        if (res.data.must_change_password) {
          setForcePasswordModal(true);
        }
      })
      .catch(() => {
        // 401/403 is handled by api.ts interceptor
      });
    return () => {
      active = false;
    };
  }, [updateUser]);

  useEffect(() => {
    const onPasswordRequired = () => setForcePasswordModal(true);
    const onPermissionDenied = (e: Event) => {
      const detail = (e as CustomEvent<{ message?: string }>).detail;
      setRevokedBanner(
        detail?.message || 'تم تحديث صلاحيات حسابك؛ لم يعد لديك صلاحية الوصول إلى هذا القسم أو تنفيذ هذا الإجراء.',
      );
      apiClient
        .get('/user')
        .then((res) => {
          if (res.data) {
            updateUser(res.data);
          }
        })
        .catch(() => {});
    };
    window.addEventListener('providence:password-change-required', onPasswordRequired);
    window.addEventListener('providence:permission-denied', onPermissionDenied);
    return () => {
      window.removeEventListener('providence:password-change-required', onPasswordRequired);
      window.removeEventListener('providence:permission-denied', onPermissionDenied);
    };
  }, [updateUser]);

  // تمرير التبويب النشط تلقائياً ليظهر بوضوح في شريط الأقسام العلوي
  useEffect(() => {
    const activePill = document.querySelector('[aria-label="تنقل الإدارة"] [aria-current="page"]');
    if (activePill && typeof activePill.scrollIntoView === 'function') {
      activePill.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' as ScrollBehavior });
    }
  }, [location.pathname]);

  const toggleDarkMode = () => {
    const next = !dark;
    setDarkMode(next);
    setDark(next);
  };

  const handleLogout = async () => {
    await requestSafeLogout(() => navigate('/login'));
  };

  const displayName = String(user?.first_name || (user as any)?.name || 'مدير النظام');
  const primaryAdmin = isPrimaryAdmin();
  const mustChangePassword = Boolean(user?.must_change_password || forcePasswordModal);

  const visiblePills = ADMIN_PILLS.filter((item) => {
    if (primaryAdmin) {
      return true;
    }
    if (item.primaryOnly) {
      return false;
    }
    if (!item.permission) {
      return true;
    }
    if (Array.isArray(item.permission)) {
      return item.permission.some((p) => hasPermission(p));
    }
    return hasPermission(item.permission);
  });

  // التحقق الحي من صلاحية المسار الحالي لإخفاء بيانات القسم فوراً عند سحب الصلاحية أثناء الجلسة
  const isCurrentRoutePermitted = (() => {
    if (primaryAdmin) return true;
    const p = location.pathname;
    if (p === '/admin' || p === '/admin/dashboard' || p.startsWith('/admin/profile')) return true;
    if (p.startsWith('/admin/messages')) return hasPermission('manage_announcements');
    const matched = ADMIN_PILLS.filter((item) => item.to !== '/admin').find((item) => p.startsWith(item.to));
    if (!matched) return true;
    if (matched.primaryOnly) return false;
    if (!matched.permission) return true;
    if (Array.isArray(matched.permission)) {
      return matched.permission.some((perm) => hasPermission(perm));
    }
    return hasPermission(matched.permission);
  })();

  const navItems = [
    { to: '/admin', label: 'الرئيسية', icon: Home, end: true, show: true },
    {
      to: '/admin/timetable',
      label: 'الجدول',
      icon: Calendar,
      end: false,
      show: primaryAdmin || hasPermission('manage_calendar'),
    },
    {
      to: '/admin/messages',
      label: 'الرسائل',
      icon: MessageSquare,
      end: false,
      show: primaryAdmin || hasPermission('manage_announcements'),
    },
    { to: '/admin/profile', label: 'حسابي', icon: User, end: false, show: true },
  ].filter((item) => item.show);

  return (
    <div
      className="min-h-screen school-doodle-bg text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200 print:bg-white print:min-h-0 print:text-black"
      dir="rtl"
    >
      {/* إجبار العضو الفرعي على تغيير كلمة السر المؤقتة عند أول دخول */}
      {mustChangePassword && (
        <AdminForcePasswordModal onSuccess={() => setForcePasswordModal(false)} />
      )}

      {/* Top Header */}
      <header className="enaya-appbar sticky top-0 z-40 pt-safe print:hidden">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          {/* Logo & School Name & Back Button */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <BackButton />
            <img
              src={BRAND.logo || '/brand/school-logo.png'}
              alt="شعار مركب العناية للتعليم الخاص"
              className="enaya-logo shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-extrabold text-xs sm:text-sm text-white truncate">
                  مركب العناية للتعليم الخاص
                </span>
                <span className="enaya-role-badge !px-2 !py-0.5 !text-[10px] inline-flex items-center gap-1 shrink-0">
                  <ShieldCheck className="w-3 h-3 text-slate-900 shrink-0" />
                  {primaryAdmin ? 'المدير الرئيسي' : (user?.role_label || 'فريق الإدارة')}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-white/75 truncate">
                مرحباً بك، <span className="font-semibold text-white/95">{displayName}</span>
              </p>
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleDarkMode}
              title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
              className="enaya-icon-btn cursor-pointer"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-300" />}
            </button>

            {(primaryAdmin || hasPermission('manage_announcements')) && (
              <NavLink
                to="/admin/messages"
                className="enaya-icon-btn relative"
                title="مركز الرسائل"
              >
                <Bell className="w-4 h-4" />
              </NavLink>
            )}

            <button
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="enaya-icon-btn cursor-pointer text-rose-300 hover:text-rose-400"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <OfflineBanner />

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-4 py-5 pb-32 space-y-5 print:max-w-none print:w-full print:p-0 print:m-0 print:space-y-0">
        {/* شريط الأقسام السريعة للإدارة */}
        <nav
          className="flex gap-2 overflow-x-auto pb-2 pt-0.5 -mx-1 px-1 print:hidden scrollbar-none"
          dir="rtl"
          aria-label="تنقل الإدارة"
        >
          {visiblePills.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `shrink-0 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all ${
                  isActive
                    ? 'bg-[#0e0e16] dark:bg-amber-400 text-amber-400 dark:text-slate-950 shadow-sm ring-2 ring-amber-400/40 dark:ring-amber-300/60 border border-amber-500/40 dark:border-amber-300'
                    : 'bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/90 hover:text-slate-950 dark:hover:text-white border border-slate-300/85 dark:border-slate-700 shadow-2xs'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {revokedBanner && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center justify-between gap-2 print:hidden">
            <span>{revokedBanner}</span>
            <button
              onClick={() => setRevokedBanner(null)}
              className="text-amber-700 dark:text-amber-300 hover:text-amber-950 dark:hover:text-white font-black px-2 py-0.5 rounded-lg"
            >
              إغلاق
            </button>
          </div>
        )}

        {isCurrentRoutePermitted ? (
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        ) : (
          <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-rose-200 dark:border-rose-900/50 shadow-xs space-y-3">
            <p className="text-sm font-black text-rose-700 dark:text-rose-400">
              هذا القسم غير متاح ضمن صلاحيات حسابك الحالية
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تم إخفاء بيانات هذا القسم لعدم توفر الصلاحية اللازمة أو بعد تحديث صلاحيات الحساب من قِبل المدير الرئيسي.
            </p>
            <button
              onClick={() => navigate('/admin')}
              className="px-5 py-2.5 rounded-2xl bg-[#0e0e16] text-amber-400 text-xs font-extrabold cursor-pointer"
            >
              العودة إلى لوحة القيادة
            </button>
          </div>
        )}
      </main>

      {/* Bottom Navigation (Floating curved card with safe area) */}
      <nav className="fixed bottom-0 inset-x-0 z-50 px-4 pb-[max(env(safe-area-inset-bottom,0px),16px)] pointer-events-none print:hidden">
        <div className="enaya-bottomnav max-w-4xl mx-auto flex items-stretch px-2 py-2 pointer-events-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.end
              ? location.pathname === item.to || location.pathname === `${item.to}/dashboard`
              : location.pathname.startsWith(item.to);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={`enaya-tab flex-1 flex flex-col items-center justify-center gap-1 py-1.5 ${
                  isActive ? 'is-active' : ''
                }`}
              >
                <div className="enaya-tab-ic">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] tracking-tight">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* CSS عزل الطباعة */}
      <style>{`
        @media print {
          header, nav, aside, footer, button, .print\\:hidden, [aria-label="تنقل الإدارة"] {
            display: none !important;
          }
          body, #root, main {
            background: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  );
}
