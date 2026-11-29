import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { requestSafeLogout } from '../../lib/logoutGuard';
import {
  CalendarCheck,
  Award,
  CreditCard,
  BookOpen,
  Settings,
  LogOut,
  ChevronLeft,
  Bell,
} from 'lucide-react';

export default function MorePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const handleLogout = async () => {
    await requestSafeLogout(() => navigate('/login'));
  };

  const userFirst = typeof user?.first_name === 'string' ? user.first_name : '';
  const userLast = typeof user?.last_name === 'string' ? user.last_name : '';
  const userInitial = userFirst.charAt(0) || 'و';
  const userFullName = (userFirst + ' ' + userLast).trim() || 'ولي أمر';
  const userPhone = typeof user?.phone === 'string' ? user.phone : 'رقم الهاتف غير مسجل';

  const sections = [
    {
      title: 'الشؤون التعليمية والأكاديمية',
      items: [
        {
          label: 'الامتحانات وجداول الاختبارات',
          desc: 'مواعيد الامتحانات القادمة والعد التنازلي',
          icon: CalendarCheck,
          to: '/parent/exams',
          color: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
        },
        {
          label: 'الامتحانات التجريبية ونتائجها',
          desc: 'الأعداد المعتمدة والمعدلات المرجعية للدورات التجريبية',
          icon: Award,
          to: '/parent/mock-exams',
          color: 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400',
        },
        {
          label: 'النتائج والأعداد المدرسية',
          desc: 'كشف الأعداد والتقييمات الفصلية',
          icon: Award,
          to: '/parent/results',
          color: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
        },
        {
          label: 'التمارين والموارد التعليمية',
          desc: 'ملفات الدعم والتمارين الإضافية للتحميل',
          icon: BookOpen,
          to: '/parent/exercises',
          color: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
        },
      ],
    },
    {
      title: 'الشؤون المالية والإدارية',
      items: [
        {
          label: 'التسديد',
          desc: 'متابعة حالة تسديد الأقساط الشهرية',
          icon: CreditCard,
          to: '/parent/payments',
          color: 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400',
        },
        {
          label: 'الإعلانات المدرسية العامة',
          desc: 'بلاغات الإدارة والأنشطة والرحلات',
          icon: Bell,
          to: '/parent/announcements',
          color: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400',
        },
      ],
    },
    {
      title: 'الحساب والإعدادات',
      items: [
        {
          label: 'إعدادات الحساب',
          desc: 'تعديل البيانات الشخصية وكلمة المرور',
          icon: Settings,
          to: '/parent/settings',
          color: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300',
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Profile Summary */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-13 h-13 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-xs">
            {userInitial}
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              {userFullName}
            </h3>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              {userPhone}
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold rounded-xl">
          حساب وليّ نشط
        </span>
      </div>

      {/* Navigation Sections */}
      {sections.map((sec) => (
        <div key={sec.title} className="space-y-2.5">
          <h4 className="text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-2">
            {sec.title}
          </h4>

          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/80 shadow-xs overflow-hidden divide-y divide-slate-100 dark:divide-slate-700/60">
            {sec.items.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  onClick={() => navigate(item.to)}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/80 dark:hover:bg-slate-700/40 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`p-2.5 rounded-2xl ${item.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h5 className="font-extrabold text-xs text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {item.label}
                      </h5>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <div className="text-slate-300 group-hover:text-indigo-600 transition-colors">
                    <ChevronLeft className="w-5 h-5" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Logout Action */}
      <button
        onClick={handleLogout}
        className="w-full py-3.5 px-4 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-black rounded-2xl border border-rose-200/80 dark:border-rose-900/60 flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
      >
        <LogOut className="w-4 h-4" />
        <span>تسجيل الخروج من الحساب</span>
      </button>
    </div>
  );
}
