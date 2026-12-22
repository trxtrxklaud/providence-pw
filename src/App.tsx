import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { initTheme, applyRoleTheme } from './lib/theme';
import { isBrowserOnline } from './lib/networkState';
import { initOfflineSyncEngine, processSyncQueue } from './lib/offlineSyncQueue';
import { LogoutWarningModal } from './components/ui/LogoutWarningModal';
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt';
import { KidsErrorBoundary } from './modules/kids/components/KidsErrorBoundary';

// Eager critical entry screen & role shells
import Login from './screens/Login';
import ParentLayout from './layouts/ParentLayout';
import TeacherLayout from './layouts/TeacherLayout';
import AdminLayout from './layouts/AdminLayout';
import SuperAdminLayout from './layouts/SuperAdminLayout';

// Lazy-loaded secondary screens & heavy portal pages (code splitting)
const GmailLogin = lazy(() => import('./screens/GmailLogin'));
const ParentRegister = lazy(() => import('./screens/ParentRegister'));
const ParentActivatePage = lazy(() => import('./screens/ParentActivatePage'));
const Dashboard = lazy(() => import('./screens/Dashboard'));
const Unauthorized = lazy(() => import('./screens/Unauthorized'));
const Splash = lazy(() => import('./pages/Splash'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ResourcesPage = lazy(() => import('./pages/shared/ResourcesPage'));

// Parent Pages
const ParentDashboardPage = lazy(() => import('./pages/parent/DashboardPage'));
const ChildrenPage = lazy(() => import('./pages/parent/ChildrenPage'));
const ChildDetailPage = lazy(() => import('./pages/parent/ChildDetailPage'));
const HomeworkPage = lazy(() => import('./pages/parent/HomeworkPage'));
const MessagesPage = lazy(() => import('./pages/parent/MessagesPage'));
const MorePage = lazy(() => import('./pages/parent/MorePage'));
const ExamsPage = lazy(() => import('./pages/parent/ExamsPage'));
const ResultsPage = lazy(() => import('./pages/parent/ResultsPage'));
const PaymentsPage = lazy(() => import('./pages/parent/PaymentsPage'));
const ClubsPage = lazy(() => import('./pages/parent/ClubsPage'));
const ExercisesPage = lazy(() => import('./pages/parent/ExercisesPage'));
const SettingsPage = lazy(() => import('./pages/parent/SettingsPage'));
const ParentInboxPage = lazy(() => import('./pages/parent/ParentInboxPage'));
const ParentAnnouncementsPage = lazy(() => import('./pages/parent/ParentAnnouncementsPage'));
const ParentTimetablePage = lazy(() => import('./pages/parent/TimetablePage'));
const ParentMockExamsPage = lazy(() => import('./pages/parent/ParentMockExamsPage'));
const ParentSchoolFilesPage = lazy(() => import('./pages/parent/ParentSchoolFilesPage'));
const ParentReportCardsPage = lazy(() => import('./pages/parent/ParentReportCardsPage'));

const KidsChildrenPage = lazy(() => import('./modules/kids/pages/KidsChildrenPage'));
const KidsMaterialsPage = lazy(() => import('./modules/kids/pages/KidsMaterialsPage'));
const KidsGamesPage = lazy(() => import('./modules/kids/pages/KidsGamesPage'));
const KidsReflectionPilotPage = lazy(() => import('./modules/kids/pages/KidsReflectionPilotPage'));
const KIDS_REFLECTION_PILOT_ENABLED = import.meta.env.VITE_ENABLE_KIDS_REFLECTION_PILOT === 'true';
const KidsStoriesPage = lazy(() => import('./modules/kids/pages/KidsStoriesPage'));
const KidsArtMuseumPage = lazy(() => import('./modules/kids/art/KidsArtMuseumPage'));
const KidsQuickDraw = lazy(() => import('./modules/kids/art/KidsQuickDraw'));
const KidsMentalMathPage = lazy(() => import('./modules/kids/math/KidsMentalMathPage'));
const KidsAdminContentsPage = lazy(() => import('./modules/kids/pages/KidsAdminContentsPage'));
const KidsTeacherContentsPage = lazy(() => import('./modules/kids/pages/KidsTeacherContentsPage'));
const KidsLayout = lazy(() => import('./components/KidsLayout'));
const HolidayBookPage = lazy(() => import('./features/holiday-book/pages/HolidayBookPage'));
const FirstYearGamesPage = lazy(() => import('./features/holiday-book/pages/FirstYearGamesPage'));
const AnthemPage = lazy(() => import('./features/holiday-book/pages/AnthemPage'));
const AnimalSoundsPage = lazy(() => import('./features/holiday-book/pages/AnimalSoundsPage'));
const SmartKidsQuizPage = lazy(() => import('./features/holiday-book/pages/SmartKidsQuizPage'));

// Teacher Pages
const TeacherDashboardPage = lazy(() => import('./pages/teacher/TeacherDashboardPage'));
const TeacherTimetablePage = lazy(() => import('./pages/teacher/TeacherTimetablePage'));
const TeacherMessagesPage = lazy(() => import('./pages/teacher/TeacherMessagesPage'));
const TeacherStudentsPage = lazy(() => import('./pages/teacher/TeacherStudentsPage'));
const TeacherMockExamsPage = lazy(() => import('./pages/teacher/TeacherMockExamsPage'));
const TeacherSchoolFilesPage = lazy(() => import('./pages/teacher/TeacherSchoolFilesPage'));

// Admin Pages
const AdminDashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminUnpaidPage = lazy(() => import('./pages/admin/UnpaidPage'));
const AdminStudentsPage = lazy(() => import('./pages/admin/StudentsPage'));
const SectionsPage = lazy(() => import('./pages/admin/SectionsPage'));
const TeachersPage = lazy(() => import('./pages/admin/TeachersPage'));
const TimetablePage = lazy(() => import('./pages/admin/TimetablePage'));
const TimetableStudioPage = lazy(() => import('./pages/admin/TimetableStudioPage'));
const ActivationManagementPage = lazy(() => import('./pages/admin/ActivationManagementPage'));
const ParentPaymentsPage = lazy(() => import('./pages/admin/ParentPaymentsPage'));
const AdminMessagesPage = lazy(() => import('./pages/admin/AdminMessagesPage'));
const AdminResourcesPage = lazy(() => import('./pages/admin/AdminResourcesPage'));
const AdminAttendancePage = lazy(() => import('./pages/admin/AdminAttendancePage'));
const AdminTeamPage = lazy(() => import('./pages/admin/AdminTeamPage'));
const AdminActivityLogPage = lazy(() => import('./pages/admin/AdminActivityLogPage'));
const AdminMockExamsPage = lazy(() => import('./pages/admin/AdminMockExamsPage'));
const AdminResultsPage = lazy(() => import('./pages/admin/AdminResultsPage'));
const AdminSchoolFilesPage = lazy(() => import('./pages/admin/AdminSchoolFilesPage'));
const AdminReportCardsPage = lazy(() => import('./pages/admin/AdminReportCardsPage'));
const HolidayBookAuditPage = lazy(() => import('./features/holiday-book/pages/HolidayBookAuditPage'));

export function RouteFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center p-8" dir="rtl">
      <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-300">
        <div className="w-8 h-8 rounded-full border-3 border-slate-300 dark:border-slate-600 border-t-amber-500 animate-spin" />
        <span className="text-xs font-bold">جاري تحميل القسم...</span>
      </div>
    </div>
  );
}

function ProtectedRoute({ children, allowedRoles }: {
  children: React.ReactNode,
  allowedRoles: string[]
}) {
  const { user, activeRole, isAuthenticated } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    if (location.pathname === '/teacher/school-files') {
      const nextTarget = encodeURIComponent(location.pathname + location.search);
      return <Navigate to={`/login?next=${nextTarget}`} replace />;
    }
    return <Navigate to="/login" replace />;
  }

  const role = activeRole || (typeof user.role === 'string' ? user.role : user.role?.name || '');
  if (!allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}

const FIRST_OPEN_INTRO_KEY = 'providence_book_intro_seen_v2';

function shouldShowFirstOpenIntro() {
  return false;
}

function App() {
  const activeRole = useAuthStore((state) => state.activeRole);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = activeRole || (typeof user?.role === 'string' ? user?.role : user?.role?.name || '');
  const [showFirstOpenIntro, setShowFirstOpenIntro] = React.useState(shouldShowFirstOpenIntro);

  const completeFirstOpenIntro = React.useCallback(() => {
    try {
      localStorage.setItem(FIRST_OPEN_INTRO_KEY, 'seen');
    } catch {
      // التخزين المحلي قد يكون معطلاً؛ لا نمنع فتح التطبيق.
    }
    setShowFirstOpenIntro(false);
  }, []);

  React.useEffect(() => {
    initTheme(role);
    initOfflineSyncEngine();
  }, []);

  React.useEffect(() => {
    if (isAuthenticated && user?.id && isBrowserOnline()) {
      void processSyncQueue();
    }
  }, [isAuthenticated, user?.id]);

  React.useEffect(() => {
    applyRoleTheme(role);
  }, [role]);


  React.useEffect(() => {
    const handleUnauthorized = () => {
      useAuthStore.getState().logout();
    };
    window.addEventListener('providence:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('providence:unauthorized', handleUnauthorized);
  }, []);


  return (
    <BrowserRouter>
      <PwaUpdatePrompt />
      <LogoutWarningModal />
      <KidsErrorBoundary>
        <Suspense fallback={<RouteFallback />}>
        {showFirstOpenIntro && <Splash onComplete={completeFirstOpenIntro} />}
        <Routes>
        {/* Public */}
        <Route path="/login" element={<Login />} />
        {KIDS_REFLECTION_PILOT_ENABLED && (
          <Route path="/jeux-reflexion" element={<KidsReflectionPilotPage />} />
        )}
        <Route path="/login-phone" element={<Login />} />
        <Route path="/login-gmail" element={<GmailLogin />} />
        <Route path="/register" element={<ParentRegister />} />
        <Route path="/share-target" element={<Navigate to="/teacher/school-files?shared=1" replace />} />

        {/* Parent Routes */}
        <Route
          path="/parent"
          element={
            <ProtectedRoute allowedRoles={['parent']}>
              <ParentLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ParentDashboardPage />} />
          <Route path="dashboard" element={<ParentDashboardPage />} />
          <Route path="activate" element={<ParentActivatePage />} />
          <Route path="children" element={<ChildrenPage />} />
          <Route path="children/:childId" element={<ChildDetailPage />} />
          <Route path="homework" element={<HomeworkPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="exams" element={<ExamsPage />} />
          <Route path="results" element={<ResultsPage />} />
          <Route path="mock-exams" element={<ParentMockExamsPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="clubs" element={<ClubsPage />} />
          <Route path="exercises" element={<ExercisesPage />} />
          <Route path="kids" element={<KidsChildrenPage />} />
          <Route path="kids/:childId/materials" element={<KidsMaterialsPage />} />
          <Route path="kids/:childId/games" element={<KidsGamesPage />} />
          <Route path="kids/:childId/stories" element={<KidsStoriesPage />} />
          <Route path="kids/:childId/museum" element={<KidsArtMuseumPage />} />
          <Route path="kids/:childId/draw" element={<KidsQuickDraw />} />
          <Route path="kids/:childId/math" element={<KidsMentalMathPage />} />
          <Route path="kids/:childId/holiday-book" element={<HolidayBookPage mode="parent" />} />
          <Route path="kids/:childId/first-year-games" element={<FirstYearGamesPage />} />
          <Route path="kids/:childId/anthem" element={<AnthemPage />} />
          <Route path="kids/:childId/animals" element={<AnimalSoundsPage />} />
          <Route path="kids/:childId/quiz" element={<SmartKidsQuizPage />} />
          <Route path="school-files" element={<ParentSchoolFilesPage />} />
          <Route path="report-cards" element={<ParentReportCardsPage />} />
          <Route path="resources" element={<ResourcesPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="timetable" element={<ParentTimetablePage />} />
          <Route path="announcements" element={<ParentAnnouncementsPage />} />
          <Route path="notifications" element={<ParentInboxPage />} />
          <Route path="inbox" element={<ParentInboxPage />} />
        </Route>

        {/* Teacher Routes */}
        <Route
          path="/teacher"
          element={
            <ProtectedRoute allowedRoles={['teacher', 'teacher_female']}>
              <TeacherLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<TeacherDashboardPage />} />
          <Route path="dashboard" element={<TeacherDashboardPage />} />
          <Route path="timetable" element={<TeacherTimetablePage />} />
          <Route path="messages" element={<TeacherMessagesPage />} />
          <Route path="students" element={<TeacherStudentsPage />} />
          <Route path="mock-exams" element={<TeacherMockExamsPage />} />
          <Route path="attendance" element={<TeacherDashboardPage />} />
          <Route path="grades" element={<TeacherDashboardPage />} />
          <Route path="homework" element={<TeacherDashboardPage />} />
          <Route path="school-files" element={<TeacherSchoolFilesPage />} />
          <Route path="resources" element={<ResourcesPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin', 'super-admin', 'cashier', 'accountant']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="team" element={<AdminTeamPage />} />
          <Route path="activity-log" element={<AdminActivityLogPage />} />
          <Route path="mock-exams" element={<AdminMockExamsPage />} />
          <Route path="grades" element={<AdminResultsPage />} />
          <Route path="teachers" element={<TeachersPage />} />
          <Route path="sections" element={<SectionsPage />} />
          <Route path="attendance" element={<AdminAttendancePage />} />
          <Route path="timetable" element={<TimetablePage />} />
          <Route path="unpaid" element={<AdminUnpaidPage />} />
          <Route path="activation" element={<ActivationManagementPage />} />
          <Route path="parent-payments" element={<ParentPaymentsPage />} />
          <Route path="students" element={<AdminStudentsPage />} />
          <Route path="studio" element={<TimetableStudioPage />} />
          <Route path="messages" element={<AdminMessagesPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="manage" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="school-files" element={<AdminSchoolFilesPage />} />
          <Route path="report-cards" element={<AdminReportCardsPage />} />
          <Route
            path="holiday-book/audit"
            element={
              <ProtectedRoute allowedRoles={['admin', 'super-admin']}>
                <HolidayBookAuditPage />
              </ProtectedRoute>
            }
          />
          <Route path="resources" element={<AdminResourcesPage />} />
          <Route path="*" element={<AdminDashboardPage />} />
        </Route>

        {/* Super Admin Routes */}
        <Route path="/super-admin/*" element={
          <ProtectedRoute allowedRoles={['super-admin']}>
            <SuperAdminLayout />
          </ProtectedRoute>
        } />

        {/* General Dashboard & Unauthorized */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Kids Content Management */}
        <Route
          path="/kids/admin/contents"
          element={
            <ProtectedRoute allowedRoles={['admin', 'super-admin']}>
              <KidsAdminContentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kids/teacher/contents"
          element={
            <ProtectedRoute allowedRoles={['teacher', 'teacher_female']}>
              <KidsTeacherContentsPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Kids Space */}
        <Route
          path="/admin/kids/:childId"
          element={
            <ProtectedRoute allowedRoles={['admin', 'super-admin']}>
              <KidsLayout basePath="/admin/kids" />
            </ProtectedRoute>
          }
        >
          <Route path="materials" element={<KidsMaterialsPage />} />
          <Route path="museum" element={<KidsArtMuseumPage />} />
          <Route path="draw" element={<KidsQuickDraw />} />
          <Route path="math" element={<KidsMentalMathPage />} />
          <Route path="holiday-book" element={<HolidayBookPage mode="admin" />} />
          <Route path="first-year-games" element={<FirstYearGamesPage />} />
          <Route path="anthem" element={<AnthemPage />} />
          <Route path="animals" element={<AnimalSoundsPage />} />
          <Route path="quiz" element={<SmartKidsQuizPage />} />
        </Route>

        {/* Teacher Kids Space */}
        <Route
          path="/teacher/kids/:childId"
          element={
            <ProtectedRoute allowedRoles={['teacher', 'teacher_female']}>
              <KidsLayout basePath="/teacher/kids" />
            </ProtectedRoute>
          }
        >
          <Route path="materials" element={<KidsMaterialsPage />} />
          <Route path="museum" element={<KidsArtMuseumPage />} />
          <Route path="draw" element={<KidsQuickDraw />} />
          <Route path="math" element={<KidsMentalMathPage />} />
          <Route path="holiday-book" element={<HolidayBookPage mode="parent" />} />
          <Route path="first-year-games" element={<FirstYearGamesPage />} />
          <Route path="anthem" element={<AnthemPage />} />
          <Route path="animals" element={<AnimalSoundsPage />} />
          <Route path="quiz" element={<SmartKidsQuizPage />} />
        </Route>

        {/* Default */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
        </Suspense>
      </KidsErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
