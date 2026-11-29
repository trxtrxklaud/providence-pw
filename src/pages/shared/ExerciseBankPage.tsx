import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle, Database } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  EXERCISES,
  SUBJECTS,
  TYPE_LABELS,
  TRIMESTER_LABELS,
  type SubjectKey,
  type ExType,
  type Exercise,
} from '../../data/exerciseBank';

const YEAR_LABELS: Record<number, string> = {
  1: 'السنة الأولى', 2: 'السنة الثانية', 3: 'السنة الثالثة',
  4: 'السنة الرابعة', 5: 'السنة الخامسة', 6: 'السنة السادسة',
};

// Tunisian grading: years 1-2 → /10, years 3-6 → /20
const maxScore = (y: number) => (y <= 2 ? 10 : 20);

type Phase = 'select' | 'quiz' | 'result';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function ExerciseBankPage() {
  const [phase, setPhase] = useState<Phase>('select');
  const [year, setYear] = useState(3);
  const [subject, setSubject] = useState<SubjectKey | 'all'>('all');
  const [trimester, setTrimester] = useState<1 | 2 | 3 | 'all'>(1);
  const [exType, setExType] = useState<ExType | 'all'>('all');

  const [quiz, setQuiz] = useState<Exercise[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  const available = useMemo(
    () =>
      EXERCISES.filter(
        (e) =>
          e.year === year &&
          (subject === 'all' || e.subject === subject) &&
          (trimester === 'all' || e.trimester === trimester) &&
          (exType === 'all' || e.type === exType),
      ),
    [year, subject, trimester, exType],
  );

  const subjectCounts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const e of EXERCISES) {
      if (e.year === year && (trimester === 'all' || e.trimester === trimester)) {
        out[e.subject] = (out[e.subject] || 0) + 1;
      }
    }
    return out;
  }, [year, trimester]);

  const startQuiz = () => {
    if (available.length === 0) return;
    setQuiz(shuffle(available).slice(0, Math.min(10, available.length)));
    setAnswers({});
    setChecked(false);
    setPhase('quiz');
  };

  const correctCount = checked
    ? quiz.filter((q) => (answers[q.id] || '').trim().toLowerCase() === q.answer.toLowerCase()).length
    : 0;
  const score = quiz.length > 0 ? Math.round((correctCount / quiz.length) * maxScore(year)) : 0;

  const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
  const isCorrect = (q: Exercise) => norm(answers[q.id] || '') === norm(q.answer);

  // ─── SELECT PHASE ───
  if (phase === 'select') {
    return (
      <div className="max-w-3xl mx-auto space-y-5" dir="rtl">
        <div className="flex items-center gap-3">
          <Link to="/resources" className="flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-800">
            <ArrowRight className="w-4 h-4 rotate-180" />
          </Link>
          <div className="w-11 h-11 rounded-2xl bg-black text-white border border-black flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">بنك التمارين</h1>
            <p className="text-xs text-slate-500">Banque d'exercices — المنهاج التونسي · السنة 1–6</p>
          </div>
        </div>

        {/* Year */}
        <div>
          <p className="text-xs font-bold text-slate-500 mb-2">السنة / Année</p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[1, 2, 3, 4, 5, 6].map((y) => (
              <button
                key={y}
                onClick={() => setYear(y)}
                className={`rounded-xl py-2.5 px-1 text-xs font-bold transition-all cursor-pointer ${
                  y === year
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        {/* Trimester */}
        <div>
          <p className="text-xs font-bold text-slate-500 mb-2">الثلاثي / Trimestre</p>
          <div className="grid grid-cols-4 gap-2">
            {([1, 2, 3] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTrimester(t)}
                className={`rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  trimester === t
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-400'
                }`}
              >
                {TRIMESTER_LABELS[t]}
              </button>
            ))}
            <button
              onClick={() => setTrimester('all')}
              className={`rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
                trimester === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-400'
              }`}
            >
              الكل
            </button>
          </div>
        </div>

        {/* Subject */}
        <div>
          <p className="text-xs font-bold text-slate-500 mb-2">المادة / Matière</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              onClick={() => setSubject('all')}
              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                subject === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
              }`}
            >
              <span>كل المواد</span>
              <span className="text-[10px] opacity-70">{Object.values(subjectCounts).reduce((a, b) => a + b, 0)}</span>
            </button>
            {(Object.keys(SUBJECTS) as SubjectKey[]).map((k) => {
              const s = SUBJECTS[k];
              const n = subjectCounts[k] || 0;
              return (
                <button
                  key={k}
                  onClick={() => setSubject(k)}
                  disabled={n === 0}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    subject === k
                      ? 'bg-indigo-600 text-white'
                      : n === 0
                        ? 'bg-slate-50 border border-slate-100 text-slate-300 cursor-not-allowed'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
                  }`}
                >
                  <span>{s.icon} {s.ar}</span>
                  <span className="text-[10px] opacity-70">{n || '—'}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Type */}
        <div>
          <p className="text-xs font-bold text-slate-500 mb-2">نوع التمرين / Type</p>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            <button
              onClick={() => setExType('all')}
              className={`rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
                exType === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              الكل
            </button>
            {(Object.keys(TYPE_LABELS) as ExType[]).map((t) => (
              <button
                key={t}
                onClick={() => setExType(t)}
                className={`rounded-xl py-2.5 text-[11px] font-bold transition-all cursor-pointer ${
                  exType === t ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {TYPE_LABELS[t].icon} {TYPE_LABELS[t].ar}
              </button>
            ))}
          </div>
        </div>

        {/* Start */}
        <button
          onClick={startQuiz}
          disabled={available.length === 0}
          className="slush-btn w-full disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {available.length > 0
            ? `🚀 ابدأ (${available.length} تمرين متاح — سيُعرض ${Math.min(10, available.length)})`
            : 'لا توجد تمارين بهذه التصفية'}
        </button>
      </div>
    );
  }

  // ─── QUIZ PHASE ───
  if (phase === 'quiz') {
    return (
      <div className="max-w-3xl mx-auto pb-24 md:pb-8" dir="rtl">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setPhase('select')}
            className="flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 rotate-180" /> رجوع
          </button>
          <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
            {YEAR_LABELS[year]} · {trimester === 'all' ? 'كل الثلاثيات' : TRIMESTER_LABELS[trimester]}
          </span>
        </div>

        <div className="bg-black rounded-[20px] border border-black p-4 text-white mb-4">
          <h1 className="text-base font-extrabold">
            {subject === 'all' ? 'تمارين شاملة' : SUBJECTS[subject].ar}
          </h1>
          <p className="text-[11px] text-white/70">
            {subject === 'all' ? '' : SUBJECTS[subject].fr + ' · '}
            {exType === 'all' ? 'أنواع متعددة' : TYPE_LABELS[exType].ar}
          </p>
        </div>

        <div className="space-y-2.5">
          {quiz.map((q, i) => {
            const s = SUBJECTS[q.subject];
            const isMcq = q.type === 'mcq';
            return (
              <div key={q.id} className="bg-white rounded-xl border-2 border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">{s.icon} {s.ar}</span>
                  <span className="text-[10px] font-bold text-slate-300 mr-auto">{TYPE_LABELS[q.type].icon} {TYPE_LABELS[q.type].ar}</span>
                </div>
                <p className="font-bold text-slate-800 leading-relaxed">{q.q}</p>
                {isMcq && q.options ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {q.options.map((opt) => {
                      const sel = answers[q.id] === opt;
                      const correct = checked && norm(opt) === norm(q.answer);
                      const wrong = checked && sel && !correct;
                      return (
                        <button
                          key={opt}
                          disabled={checked}
                          onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                          className={`px-3 py-2.5 rounded-lg border-2 text-sm font-bold transition-all cursor-pointer ${
                            correct
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                              : wrong
                                ? 'border-rose-400 bg-rose-50 text-rose-700'
                                : sel
                                  ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                                  : 'border-slate-200 hover:border-indigo-300 text-slate-600'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      value={answers[q.id] || ''}
                      disabled={checked}
                      onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                      inputMode={/^[\d.]+$/.test(q.answer) ? 'decimal' : 'text'}
                      className={`flex-1 px-3 py-2.5 rounded-lg border-2 font-bold text-lg text-center outline-none transition-colors disabled:bg-slate-50 ${
                        checked
                          ? isCorrect(q)
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                            : 'border-rose-400 bg-rose-50 text-rose-700'
                          : 'border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20'
                      }`}
                      placeholder="اكتب إجابتك…"
                    />
                    {checked && (isCorrect(q) ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0" />
                    ))}
                  </div>
                )}
                {checked && !isCorrect(q) && (
                  <p className="text-xs text-emerald-700 font-bold bg-emerald-50 rounded-lg px-3 py-1.5">
                    الإجابة الصحيحة: {q.answer}
                    {q.hint && <span className="text-emerald-500 font-normal"> — {q.hint}</span>}
                  </p>
                )}
              </div>
            );
          })}
        </div>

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
              <span className={score >= maxScore(year) / 2 ? 'text-emerald-600' : 'text-rose-600'}>{score}</span>
              <span className="text-slate-300 text-2xl"> / {maxScore(year)}</span>
            </p>
            <p className="text-xs text-slate-500">
              {correctCount} إجابة صحيحة من {quiz.length}
              {' · '}
              {score >= maxScore(year) * 0.9 ? 'ممتاز! 🌟' : score >= maxScore(year) / 2 ? 'جيد، واصل! 💪' : 'راجع الدروس 📖'}
            </p>
            <button
              onClick={() => setPhase('select')}
              className="w-full py-3 rounded-xl font-bold text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
            >
              🔄 تمارين جديدة
            </button>
          </div>
        )}
      </div>
    );
  }

  return null;
}
