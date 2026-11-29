import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle, RefreshCw, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import {
  getWorksheet,
  generateWorksheet,
  type CalcItem,
} from '../../lib/worksheets';

const LEVEL_LABEL: Record<number, { ar: string; fr: string }> = {
  1: { ar: 'السنة الأولى', fr: '1ère année' },
  2: { ar: 'السنة الثانية', fr: '2ème année' },
  3: { ar: 'السنة الثالثة', fr: '3ème année' },
};

// Tunisian grading: year 1 → /10, years 2-3 → /20
const MAX_SCORE = (lvl: number) => (lvl === 1 ? 10 : 20);

const GREEN = 'bg-emerald-50 border-emerald-400 text-emerald-700';
const RED = 'bg-rose-50 border-rose-400 text-rose-700';

export default function InteractiveWorksheetPage() {
  const { level, type } = useParams<{ level: string; type: string }>();
  const lvl = Number(level) as 1 | 2 | 3;
  const def = getWorksheet(lvl, type || '');
  const [seed, setSeed] = useState(0);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const items = useMemo(
    () => (def ? generateWorksheet(def.type) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [def, seed],
  );

  useEffect(() => {
    setChecked(false);
    setAnswers({});
  }, [seed, type, level]);

  const questions = useMemo(() => {
    if (!items) return [];
    switch (items.kind) {
      case 'calc':
        return items.items.map((it: CalcItem, i) => ({
          key: `c${i}`,
          prompt: `${it.a} ${it.op} ${it.b}`,
          ans: String(it.op === '+' ? it.a + it.b : it.op === '-' ? it.a - it.b : it.a * it.b),
        }));
      case 'doubles':
        return items.items.map((it, i) => ({
          key: `d${i}`,
          prompt: it.mode === 'double' ? `ضعف ${it.a / 2}` : `نصف ${it.a}`,
          ans: String(it.mode === 'double' ? it.a : it.a / 2),
        }));
      case 'compare':
        return items.items.map((it, i) => ({
          key: `k${i}`,
          prompt: `${it.a} ? ${it.b}`,
          ans: it.a > it.b ? '>' : it.a < it.b ? '<' : '=',
        }));
      case 'count':
        return items.items.map((it, i) => ({
          key: `n${i}`,
          prompt: `أحسب ${it.emoji.repeat(Math.min(it.n, 6))}${it.n > 6 ? '…' : ''}`,
          ans: String(it.n),
        }));
      case 'decomp': {
        const label = (p: string) => (p === 'c' ? 'مئات' : p === 'd' ? 'عشرات' : 'آحاد');
        const val = (n: number, p: string) =>
          p === 'c' ? Math.floor(n / 100) : p === 'd' ? Math.floor((n % 100) / 10) : n % 10;
        return items.items.flatMap((it, i) =>
          items.parts.map((p) => ({
            key: `x${i}${p}`,
            prompt: `${label(p)} العدد ${it.n}`,
            ans: String(val(it.n, p)),
          })),
        );
      }
      case 'conjugation':
        return items.items.map((it, i) => ({
          key: `v${i}`,
          prompt: it.text.replace('…………', '……'),
          ans: it.ans,
        }));
      case 'order':
        return items.items.map((it, i) => ({
          key: `o${i}`,
          prompt: `رتّب: ${it.nums.join(' ، ')} (${it.dir === 'asc' ? 'تصاعدي' : 'تنازلي'})`,
          ans: [...it.nums].sort((a, b) => (it.dir === 'asc' ? a - b : b - a)).join(' '),
        }));
      case 'plural':
        return items.items.map((it, i) => ({
          key: `p${i}`,
          prompt: `جمع: ${it.sing}`,
          ans: it.plur,
        }));
      case 'syllables':
        return items.items.map((it, i) => ({
          key: `s${i}`,
          prompt: `اقرأ المقطع: ${it.syl}`,
          ans: it.syl,
        }));
      default:
        return [];
    }
  }, [items]);

  const correctCount = useMemo(
    () => (checked ? questions.filter((q) => (answers[q.key] || '').trim().toLowerCase() === q.ans.toLowerCase()).length : 0),
    [checked, questions, answers],
  );

  const total = questions.length;
  const maxScore = MAX_SCORE(lvl);
  const score = total > 0 ? Math.round((correctCount / total) * maxScore) : 0;

  const setAns = (key: string, v: string) => setAnswers((a) => ({ ...a, [key]: v }));

  const feedbackCls = (key: string): string => {
    if (!checked) return 'border-slate-200 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/30';
    return (answers[key] || '').trim().toLowerCase() === questions.find((q) => q.key === key)?.ans.toLowerCase()
      ? GREEN
      : RED;
  };

  const FeedbackIcon = ({ k }: { k: string }) => {
    if (!checked) return null;
    const q = questions.find((x) => x.key === k);
    const ok = (answers[k] || '').trim().toLowerCase() === q?.ans.toLowerCase();
    return ok ? (
      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
    ) : (
      <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0" />
    );
  };

  if (!def || !items || total === 0) {
    return (
      <div className="p-6 text-center text-slate-500" dir="rtl">
        هذا التمرين غير متاح تفاعلياً.{' '}
        <Link to={`/resources/worksheet/${lvl}/${type}`} className="text-orange-600 font-bold">
          النسخة الورقية
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-24 md:pb-8" dir="rtl">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <Link to="/resources" className="flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-800">
          <ArrowRight className="w-4 h-4 rotate-180" /> رجوع
        </Link>
        <div className="flex gap-2">
          <button
            onClick={() => setSeed((s) => s + 1)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> تمارين جديدة
          </button>
          <Link
            to={`/resources/worksheet/${lvl}/${type}`}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            title="نسخة قابلة للطباعة"
          >
            <Printer className="w-3.5 h-3.5" /> طباعة
          </Link>
        </div>
      </div>

      {/* Title card */}
      <div className="bg-black rounded-[20px] border border-black p-4 text-white mb-4">
        <h1 className="text-base font-extrabold">{def.titleAr}</h1>
        <p className="text-[11px] text-white/70">
          {LEVEL_LABEL[lvl].ar} · {def.skillAr} · {def.insAr}
        </p>
      </div>

      {/* Questions */}
      <div className="space-y-2.5">
        {questions.map((q, i) => (
          <div
            key={q.key}
            className={`flex items-center gap-3 bg-white rounded-xl border-2 p-3.5 transition-colors ${
              checked ? (feedbackCls(q.key).includes('emerald') ? 'border-emerald-300' : 'border-rose-300') : 'border-slate-200'
            }`}
          >
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center flex-shrink-0">
              {i + 1}
            </span>
            <span className={`font-bold text-lg text-slate-800 flex-1 ${/[\u0600-\u06FF]/.test(q.prompt) ? '' : 'font-mono'}`}>
              {q.prompt}
            </span>
            <div className="relative flex-shrink-0">
              <input
                value={answers[q.key] || ''}
                onChange={(e) => setAns(q.key, e.target.value)}
                disabled={checked}
                inputMode={/^[\d >< =]+$/.test(q.ans) ? 'numeric' : 'text'}
                className={`w-28 sm:w-36 px-3 py-2 rounded-lg border-2 text-center font-bold text-lg outline-none transition-colors disabled:bg-slate-50 ${feedbackCls(q.key)}`}
                placeholder="…"
              />
            </div>
            <FeedbackIcon k={q.key} />
            {checked && feedbackCls(q.key).includes('rose') && (
              <span className="absolute" />
            )}
          </div>
        ))}
      </div>

      {/* Correction bar */}
      {!checked ? (
        <button
          onClick={() => setChecked(true)}
          className="slush-btn w-full mt-5"
        >
          ✅ صحّح إجابتي
        </button>
      ) : (
        <div className="mt-5 bg-white rounded-2xl border-2 border-slate-200 p-5 text-center space-y-3">
          <p className="text-sm font-bold text-slate-500">نتيجتك / Ta note</p>
          <p className="text-4xl font-black">
            <span className={score >= maxScore / 2 ? 'text-emerald-600' : 'text-rose-600'}>{score}</span>
            <span className="text-slate-300 text-2xl"> / {maxScore}</span>
          </p>
          <p className="text-xs text-slate-500">
            {correctCount} إجابة صحيحة من {total}
            {' · '}
            {score >= maxScore * 0.9 ? 'ممتاز! 🌟' : score >= maxScore / 2 ? 'جيد، واصل! 💪' : 'راجع التمرين مرة أخرى 📖'}
          </p>
          {/* Show corrections for wrong answers */}
          <div className="text-right space-y-1.5 pt-2 border-t border-slate-100">
            {questions
              .filter((q) => (answers[q.key] || '').trim().toLowerCase() !== q.ans.toLowerCase())
              .map((q, i) => (
                <p key={q.key} className="text-xs text-slate-600">
                  <span className="text-rose-500 font-bold">✗</span> {q.prompt} →{' '}
                  <span className="font-bold text-emerald-700">{q.ans}</span>
                  <span className="text-slate-300"> (س{i + 1})</span>
                </p>
              ))}
          </div>
          <button
            onClick={() => setSeed((s) => s + 1)}
            className="w-full py-3 rounded-xl font-bold text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            🔄 تمرين جديد
          </button>
        </div>
      )}
    </div>
  );
}
