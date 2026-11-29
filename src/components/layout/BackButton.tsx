import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/** الصفحات الجذرية الأساسية — لا يظهر فيها زر رجوع */
const ROOT_ROUTES = new Set([
  '/',
  '/login',
  '/login-phone',
  '/login-gmail',
  '/parent',
  '/parent/',
  '/parent/dashboard',
  '/teacher',
  '/teacher/',
  '/teacher/dashboard',
  '/admin',
  '/admin/',
  '/admin/dashboard',
  '/super-admin',
  '/super-admin/',
  '/super-admin/dashboard',
]);

interface BackButtonProps {
  className?: string;
  fallbackUrl?: string;
  forceShow?: boolean;
}

/**
 * زر الرجوع العصري الموحد (Global Back Button)
 * - يظهر في كافة الصفحات الداخلية عدا الصفحات الجذرية (Dashboards).
 * - دائرة زجاجية خفيفة بحد لمس 44px+ مع سهم خطي يتكيف تلقائياً مع RTL / LTR.
 */
export default function BackButton({
  className = '',
  fallbackUrl,
  forceShow = false,
}: BackButtonProps) {
  const navigate = useNavigate();
  const location = useLocation();

  // عدم الظهور في الصفحات الجذرية ما لم يُطلب صراحة عبر forceShow
  const isRoot = ROOT_ROUTES.has(location.pathname);
  if (isRoot && !forceShow) {
    return null;
  }

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // العودة في الـ Stack أو التوجه إلى الرابط الاحتياطي
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else if (fallbackUrl) {
      navigate(fallbackUrl);
    } else {
      // استنتاج الرابط الاحتياطي بحسب مسار الصفحة
      if (location.pathname.startsWith('/parent')) {
        navigate('/parent/dashboard');
      } else if (location.pathname.startsWith('/teacher')) {
        navigate('/teacher/dashboard');
      } else if (location.pathname.startsWith('/admin')) {
        navigate('/admin/dashboard');
      } else {
        navigate(-1);
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="رجوع للصفحة السابقة"
      title="رجوع"
      className={`relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-xs text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-600 active:scale-95 transition-all duration-150 cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--role-primary,#c42e75)] ${className}`}
    >
      {/* 
        في العربية (RTL): سهم يشير لليمين (ArrowRight) للرجوع.
        في اللغات الأجنبية (LTR): يلتف 180 درجة ليشير لليسار تلقائياً عبر ltr:rotate-180.
      */}
      <ArrowRight
        className="w-5 h-5 stroke-[2.2] transition-transform rtl:rotate-0 ltr:rotate-180"
        aria-hidden="true"
      />
    </button>
  );
}
