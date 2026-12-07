import { Suspense, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { requestSafeLogout } from '../lib/logoutGuard';
import { BRAND } from '../brand';
import { isDarkMode, setDarkMode } from '../lib/theme';
import BackButton from '../components/layout/BackButton';
import { OfflineBanner } from '../components/ui/OfflineBanner';
import { RouteFallback } from '../App';
import { TeacherForcePasswordModal } from '@/components/auth/TeacherForcePasswordModal';
import {
  Home,
  Calendar,
  MessageSquare,
  User,
  Bell,
  LogOut,
  Moon,
  Sun,
  GraduationCap,
  FileText,
} from 'lucide-react';

export default function TeacherLayout() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const isFemale =
    user?.gender === 'female' ||
    (user as any)?.role === 'teacher_female' ||
    (user as any)?.activeRole === 'teacher_female';

  const [dark, setDark] = useState(() => isDarkMode());

  const [mustChangePassword, setMustChangePassword] = useState(() => {
    return localStorage.getItem('providence_must_change_password') === 'true';
  });

  const toggleDarkMode = () => {
    const next = !dark;
    setDarkMode(next);
    setDark(next);
  };

  const handleLogout = async () => {
    await requestSafeLogout(() => navigate('/login'));
  };

  const displayName = String(user?.first_name || (user as any)?.name || (isFemale ? 'أستاذة' : 'أستاذ'));

  // Role Title
  const roleTitle = isFemale ? 'معلّمة' : 'معلّم';

  // Bottom Nav: Standard Tabs
  const navItems = [
    { to: '/teacher', label: 'الرئيسية', icon: Home, end: true },
    { to: '/teacher/students', label: 'تلاميذي', icon: GraduationCap, end: false },
    { to: '/teacher/timetable', label: 'الجدول', icon: Calendar, end: false },
    { to: '/teacher/messages', label: 'الرسائل', icon: MessageSquare, end: false },
    { to: '/teacher/profile', label: 'حسابي', icon: User, end: false },
  ];

  return (
    <div
      className="min-h-screen school-doodle-bg text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200"
      dir="rtl"
    >
      {/* Top Header */}
      <header className="enaya-appbar sticky top-0 z-40 pt-safe print:hidden">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          {/* Logo & School Name & Back Button */}
          <div className="flex items-center gap-2.5 min-w-0">
            <BackButton />
            <img
              src={BRAND.logo || '/brand/school-logo.png'}
              alt="شعار مركب العناية للتعليم الخاص"
              className="enaya-logo shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm text-white truncate">
                  مركب العناية للتعليم الخاص
                </span>
                <span className="enaya-role-badge inline-flex items-center gap-1 shrink-0">
                  <GraduationCap className="w-3 h-3 text-amber-400" />
                  {roleTitle}
                </span>
              </div>
              <p className="text-xs text-white/70 truncate">
                مرحباً بك، <span className="font-semibold text-white/90">{displayName}</span>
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

            <NavLink
              to="/teacher/school-files"
              className="enaya-icon-btn relative"
              title="قصص وتمارين PDF"
            >
              <FileText className="w-4 h-4 text-amber-300" />
            </NavLink>

            <NavLink
              to="/teacher/messages"
              className="enaya-icon-btn relative"
              title="الرسائل والتنبيهات"
            >
              <Bell className="w-4 h-4" />
            </NavLink>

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
      <main className="max-w-4xl mx-auto px-4 py-5 pb-32">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>

      {/* Bottom Navigation (5 Standard Tabs in Floating Card) */}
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

      {/* إجبار تغيير كلمة المرور عند أول دخول */}
      <TeacherForcePasswordModal
        isOpen={mustChangePassword}
        phone={user?.phone || ''}
        onSuccess={() => {
          localStorage.removeItem('providence_must_change_password');
          setMustChangePassword(false);
        }}
      />
    </div>
  );
}
