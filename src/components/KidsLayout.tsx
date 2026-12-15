import { Outlet, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export interface KidsLayoutProps {
  basePath: '/parent/kids' | '/admin/kids' | '/teacher/kids';
}

function resolveBackTarget(basePath: KidsLayoutProps['basePath']): {
  path: string;
  label: string;
} {
  if (basePath === '/admin/kids') {
    return { path: '/admin/students', label: 'العودة إلى قائمة التلاميذ' };
  }
  if (basePath === '/teacher/kids') {
    return { path: '/teacher/students', label: 'العودة إلى تلاميذ أقسامي' };
  }
  return { path: '/parent/children', label: 'العودة إلى الأبناء' };
}

export function KidsLayout({ basePath }: KidsLayoutProps) {
  const navigate = useNavigate();
  const back = resolveBackTarget(basePath);

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      dir="rtl"
      style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
    >
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(back.path)}
            data-testid="kids-layout-back-btn"
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>{back.label}</span>
          </button>
          <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            مساحة الطفل
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}

export default KidsLayout;
