import { Suspense, useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { requestSafeLogout } from '../lib/logoutGuard';
import { useAppStore } from '../store/useAppStore';
import { parentAPI } from '../services/parentApi';
import { parentService } from '../services/parentService';
import {
  chimeOnNewSchoolFileNotifications,
  initPdfSoundUnlock,
} from '../lib/pdfNotificationSound';
import {
  chimeOnNewPaymentNotifications,
  initPaymentSoundUnlock,
} from '../lib/paymentNotificationSound';
import {
  chimeOnNewResultNotifications,
  initResultSoundUnlock,
} from '../lib/resultNotificationSound';
import { BRAND } from '../brand';
import { isDarkMode, setDarkMode } from '../lib/theme';
import BackButton from '../components/layout/BackButton';
import { OfflineBanner } from '../components/ui/OfflineBanner';
import { ParentUpdateNotice } from '../components/ParentUpdateNotice';
import { usePullToRefresh } from '../hooks/usePullToRefresh';
import { RouteFallback } from '../App';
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
  RefreshCw,
} from 'lucide-react';

export default function ParentLayout() {
  const { user } = useAuthStore();
  const { setChildren, setActiveChild } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadCount, setUnreadCount] = useState(0);
  const [dark, setDark] = useState(() => isDarkMode());
  const [activationNotice, setActivationNotice] = useState<string | null>(null);
  const pullToRefresh = usePullToRefresh();

  useEffect(() => {
    const onActivationRequired = (evt: Event) => {
      const detail = (evt as CustomEvent<{ message?: string }>).detail;
      setActivationNotice(
        detail?.message || 'انتهت فترة التجربة المجانية. يرجى إدخال كود التفعيل الممنوح من إدارة المدرسة للمتابعة.'
      );
      if (location.pathname !== '/parent/activate') {
        navigate('/parent/activate', { replace: true });
      }
    };
    window.addEventListener('providence:activation-required', onActivationRequired);
    return () => window.removeEventListener('providence:activation-required', onActivationRequired);
  }, [location.pathname, navigate]);

  useEffect(() => {
    parentAPI
      .getHomeSummary()
      .then((data) => {
        if (data.children) {
          const list = data.children.map((c) => ({
            id: c.id,
            name: c.name,
            section: c.section,
            level: c.level,
            photo_url: c.photo_url,
          }));
          setChildren(list);
          if (list.length > 0 && !useAppStore.getState().activeChildId) {
            setActiveChild(list[0].id);
          }
        }
        if (data.today_summary) {
          setUnreadCount(
            (data.today_summary.new_notifications_count || 0) +
            (data.today_summary.unread_messages_count || 0)
          );
        }
      })
      .catch((err) => {
        console.error('Error fetching parent home summary:', err);
      });
  }, [setChildren, setActiveChild]);

  // إشعارات صوتية عبر Web Audio API (ملف PDF جديد + دفع قسط جديد)
  useEffect(() => {
    initPdfSoundUnlock();
    initPaymentSoundUnlock();
    initResultSoundUnlock();
    let cancelled = false;

    const checkNotifications = () => {
      if (cancelled || document.visibilityState === 'hidden') return;
      parentService
        .getNotifications({ forceRefresh: true })
        .then(async (list) => {
          if (cancelled || !Array.isArray(list)) return;
          const paymentPlayed = await chimeOnNewPaymentNotifications(list);
          if (!paymentPlayed) {
            const resultPlayed = await chimeOnNewResultNotifications(list);
            if (!resultPlayed) {
              await chimeOnNewSchoolFileNotifications(list);
            }
          }
        })
        .catch(() => {});
    };

    checkNotifications();
    const intervalId = window.setInterval(checkNotifications, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkNotifications();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const toggleDarkMode = () => {
    const next = !dark;
    setDarkMode(next);
    setDark(next);
  };

  const handleLogout = async () => {
    await requestSafeLogout(() => navigate('/login'));
  };

  const displayName = String(user?.first_name || (user as any)?.name || 'ولي أمر');

  // Bottom Nav: 4 Standard Tabs
  const navItems = [
    { to: '/parent', label: 'الرئيسية', icon: Home, end: true },
    { to: '/parent/timetable', label: 'الجدول', icon: Calendar, end: false },
    { to: '/parent/messages', label: 'الرسائل', icon: MessageSquare, end: false },
    { to: '/parent/settings', label: 'حسابي', icon: User, end: false },
  ];

  return (
    <div
      className="min-h-screen school-doodle-bg text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200 overscroll-y-contain"
      dir="rtl"
    >
      {/* Top Header (Charcoal Enaya AppBar) */}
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
                  <ShieldCheck className="w-3 h-3 text-pink-400" />
                  أولياء الأمور
                </span>
              </div>
              <p className="text-xs text-white/70 truncate">
                مرحباً بك، <span className="font-semibold text-white/90">{displayName}</span>
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleDarkMode}
              title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
              className="enaya-icon-btn cursor-pointer"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-300" />}
            </button>

            <NavLink
              to="/parent/notifications"
              className="enaya-icon-btn relative"
              title="الرسائل والإشعارات"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-slate-950 text-[10px] font-black rounded-full flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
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

      {/* Pull-to-refresh indicator (ParentLayout only) */}
      {pullToRefresh.status !== 'idle' && (
        <div
          role="status"
          aria-live="polite"
          data-testid="pull-to-refresh-indicator"
          className="max-w-4xl mx-auto px-4 pt-3 print:hidden"
        >
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-white/95 dark:bg-slate-800/95 border border-[#c42e75]/30 py-2 px-4 shadow-sm text-xs font-bold text-[#c42e75] dark:text-pink-300">
            <RefreshCw
              className={`w-4 h-4 ${pullToRefresh.status === 'refreshing' ? 'animate-spin' : ''}`}
            />
            <span>{pullToRefresh.label}</span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-4 py-5 pb-32">
        {activationNotice && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-400 text-amber-950 dark:text-amber-100 text-xs font-bold flex items-center justify-between gap-3"
          >
            <span>{activationNotice}</span>
            {location.pathname !== '/parent/activate' && (
              <button
                type="button"
                onClick={() => navigate('/parent/activate')}
                className="shrink-0 px-3 py-1.5 rounded-full bg-black text-white text-[11px] font-black cursor-pointer"
              >
                إدخال الكود
              </button>
            )}
          </div>
        )}
        <ParentUpdateNotice />
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>

      {/* Bottom Navigation (Floating Curved Card with Safe Area) */}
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
    </div>
  );
}