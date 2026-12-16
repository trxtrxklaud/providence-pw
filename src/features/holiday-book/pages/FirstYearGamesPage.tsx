import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Gamepad2,
  Image as ImageIcon,
  Lock,
  Palette,
} from 'lucide-react';
import { useFirstYearGuard } from '../hooks/useFirstYearGuard';
import { formatLatinNumber } from '../utils/latinDigits';

export default function FirstYearGamesPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const guard = useFirstYearGuard(childId);

  if (guard.loading) {
    return (
      <div className="p-6 text-center text-sm font-bold text-slate-500" dir="rtl">
        جارٍ التحقق من صلاحية الوصول إلى ألعاب السنة الأولى...
      </div>
    );
  }

  if (guard.status === 'forbidden') {
    return (
      <div
        dir="rtl"
        data-testid="first-year-forbidden-403"
        className="max-w-lg mx-auto my-8 bg-white dark:bg-slate-800 rounded-3xl border border-rose-200 dark:border-rose-900/50 p-6 text-center space-y-4 shadow-sm"
      >
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-mono font-bold text-rose-500" dir="ltr">
            HTTP {formatLatinNumber(guard.httpStatus)}
          </p>
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            الوصول غير متاح
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {guard.message || 'هذا المحتوى مخصص لتلاميذ السنة الأولى فقط.'}
          </p>
        </div>
        <Link
          to={guard.backToListPath}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة</span>
        </Link>
      </div>
    );
  }

  const base = `${guard.basePath}/${guard.childIdNum}`;

  const cards = [
    {
      id: 'museum',
      title: 'متحف رسوماتي',
      desc: 'معرض رسومات الطفل المحفوظة محلياً',
      to: `${base}/museum`,
      icon: ImageIcon,
      color: 'from-amber-500 to-orange-500',
    },
    {
      id: 'draw',
      title: 'ارسم رسمة',
      desc: 'لوح رسم تفاعلي بألوان وأدوات مبسطة للسنة الأولى',
      to: `${base}/draw`,
      icon: Palette,
      color: 'from-pink-500 to-[#c42e75]',
    },
    {
      id: 'math',
      title: 'الحساب الذهني',
      desc: 'تمارين الحساب الذهني حسب منهج السنة الأولى التونسي',
      to: `${base}/math`,
      icon: Calculator,
      color: 'from-indigo-500 to-blue-600',
    },
  ];

  return (
    <div dir="rtl" className="space-y-5 pb-6" data-testid="first-year-games-page">
      <div className="bg-gradient-to-l from-amber-500 to-[#c42e75] text-white rounded-3xl p-4 sm:p-5 shadow-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate(`${base}/materials`)}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition-colors cursor-pointer shrink-0"
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-black truncate flex items-center gap-1.5">
              <Gamepad2 className="w-5 h-5 shrink-0" />
              <span>ألعاب السنة الأولى</span>
            </h1>
            <p className="text-[11px] text-white/90 truncate">
              {guard.child?.name || 'تلميذ السنة الأولى'} — {formatLatinNumber(cards.length)} أنشطة تفاعلية
            </p>
          </div>
        </div>

        <Link
          to={`${base}/holiday-book`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-extrabold shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>كراس العطلة</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.id}
              to={card.to}
              data-testid={`first-year-game-${card.id}`}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-700 hover:border-indigo-400 shadow-xs transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.color} text-white flex items-center justify-center shadow-sm`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span
                  dir="ltr"
                  className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center"
                >
                  {formatLatinNumber(idx + 1)}
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  {card.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {card.desc}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
