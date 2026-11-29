import { useEffect, useMemo, useState } from 'react';
import { Printer, ArrowRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import {
  getWorksheet,
  generateWorksheet,
  type WorksheetItems,
} from '../../lib/worksheets';

const SUBJECT_LABEL: Record<string, { ar: string; fr: string }> = {
  math: { ar: 'الرياضيات', fr: 'Mathématiques' },
  ar: { ar: 'اللغة العربية', fr: 'Arabe' },
  fr: { ar: 'الفرنسية', fr: 'Français' },
};

const LEVEL_LABEL: Record<number, { ar: string; fr: string }> = {
  1: { ar: 'السنة الأولى', fr: '1ère année' },
  2: { ar: 'السنة الثانية', fr: '2ème année' },
  3: { ar: 'السنة الثالثة', fr: '3ème année' },
};

function AnswerBox({ w = '2.2rem' }: { w?: string }) {
  return (
    <span
      className="inline-block border-b-2 border-slate-400 align-bottom"
      style={{ width: w, height: '1.6rem' }}
    />
  );
}

function Body({ items }: { items: WorksheetItems }) {
  switch (items.kind) {
    case 'trace':
      return (
        <div className="space-y-5">
          {items.chars.map((ch) => (
            <div key={ch} className="flex items-center gap-3">
              <div className="w-12 h-14 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-3xl font-bold text-slate-700">
                {ch}
              </div>
              <div className="flex gap-2 flex-1">
                {Array.from({ length: items.per }).map((_, i) => (
                  <div
                    key={i}
                    className="flex-1 h-14 rounded-lg border border-slate-200 flex items-center justify-center text-3xl font-bold text-slate-300"
                  >
                    {i < 2 ? ch : ''}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      );

    case 'count':
      return (
        <div className="grid grid-cols-2 gap-4">
          {items.items.map((it, i) => (
            <div key={i} className="border-2 border-slate-200 rounded-xl p-4 flex items-center justify-between">
              <div className="text-2xl leading-relaxed max-w-[60%]">
                {Array.from({ length: it.n }).map((_, j) => <span key={j}>{it.emoji}</span>)}
              </div>
              <div className="w-12 h-12 border-2 border-slate-300 rounded-lg flex items-center justify-center text-xl font-bold text-slate-300">
                ?
              </div>
            </div>
          ))}
        </div>
      );

    case 'compare':
      return (
        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
          {items.items.map((it, i) => (
            <div key={i} className="flex items-center justify-center gap-3 text-3xl font-bold text-slate-800">
              <span>{it.a}</span>
              <span className="w-12 h-12 rounded-full border-2 border-slate-300 flex items-center justify-center text-xl text-slate-300">?</span>
              <span>{it.b}</span>
            </div>
          ))}
        </div>
      );

    case 'order':
      return (
        <div className="space-y-5">
          {items.items.map((it, i) => (
            <div key={i}>
              <p className="text-sm font-bold text-slate-600 mb-2">
                {i + 1}. {it.dir === 'asc' ? 'تصاعدي / Croissant ↗' : 'تنازلي / Décroissant ↘'}
              </p>
              <div className="flex items-center gap-2">
                <div className="flex gap-2 flex-1">
                  {it.nums.map((n, j) => (
                    <div key={j} className="w-12 h-12 rounded-lg border-2 border-slate-300 flex items-center justify-center text-lg font-bold text-slate-700">
                      {n}
                    </div>
                  ))}
                </div>
                <ArrowRight className="w-5 h-5 text-slate-300 rotate-180 rtl:rotate-0" />
                <div className="flex gap-2 flex-1">
                  {it.nums.map((_, j) => (
                    <div key={j} className="w-12 h-12 rounded-lg border-2 border-dashed border-slate-300" />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      );

    case 'calc':
      return (
        <div className="grid grid-cols-3 gap-x-6 gap-y-6">
          {items.items.map((it, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <div className="text-right font-mono text-xl leading-relaxed text-slate-800" dir="ltr">
                <div className="text-slate-400">{String(i + 1).padStart(2, '0')}</div>
                <div>{it.a}</div>
                <div>
                  {it.op} {String(it.b).padEnd(2, ' ')}
                </div>
                <div className="border-t-2 border-slate-500 mt-1">
                  <AnswerBox w="3.5rem" />
                </div>
              </div>
            </div>
          ))}
        </div>
      );

    case 'doubles':
      return (
        <div className="grid grid-cols-3 gap-x-6 gap-y-5">
          {items.items.map((it, i) => (
            <div key={i} className="text-xl font-bold text-slate-800 flex items-center gap-2 justify-center">
              <span dir="ltr">
                {it.mode === 'double' ? `2 × ${it.a / 2}` : `${it.a} ÷ 2`}
              </span>
              <span>=</span>
              <AnswerBox w="2.6rem" />
            </div>
          ))}
        </div>
      );

    case 'decomp':
      return (
        <div className="space-y-4">
          <div className="flex justify-end gap-4 text-xs font-bold text-slate-500" dir="ltr">
            {items.parts.map((p) => (
              <span key={p}>
                {p === 'c' ? 'C / مئات' : p === 'd' ? 'D / عشرات' : 'U / آحاد'}
              </span>
            ))}
          </div>
          {items.items.map((it, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-slate-100 pb-3">
              <span className="text-2xl font-extrabold text-slate-800 w-16 text-center">{it.n}</span>
              <span className="text-slate-300">=</span>
              <div className="flex gap-4 flex-1 justify-end" dir="ltr">
                {items.parts.map((p) => (
                  <div key={p} className="w-16 h-10 border-2 border-slate-300 rounded-lg flex items-center justify-center text-slate-300">
                    ?
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      );

    case 'syllables':
      return (
        <div className="space-y-5" dir="ltr">
          {items.items.map((it, i) => (
            <div key={i} className="border-2 border-slate-200 rounded-xl p-4">
              <p className="text-3xl font-extrabold text-purple-700 tracking-wide">{it.syl}</p>
              <div className="flex gap-6 mt-3">
                {it.words.map((w) => (
                  <div key={w}>
                    <p className="text-2xl font-bold text-slate-800">{w}</p>
                    <p className="text-[10px] text-slate-400 mt-1">×3 / 3 fois</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      );

    case 'conjugation':
      return (
        <div className="space-y-4" dir="ltr">
          {items.items.map((it, i) => (
            <div key={i} className="text-lg text-slate-800 flex items-baseline gap-2 border-b border-slate-100 pb-2">
              <span className="text-slate-400 font-bold text-sm w-6">{i + 1}.</span>
              <span>{it.text}</span>
              <span className="text-[10px] text-slate-400 ml-auto">({it.verb})</span>
            </div>
          ))}
        </div>
      );

    case 'plural':
      return (
        <div className="space-y-3">
          {items.items.map((it, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-xl font-bold text-slate-800 flex-1">{it.sing}</span>
              <div className="w-10 h-9 border-2 border-slate-300 rounded-lg flex items-center justify-center text-slate-300">?</div>
              <ArrowRight className="w-4 h-4 text-slate-300 rotate-180" />
              <span className="text-xl font-bold text-purple-700 flex-1 text-left">{it.plur}</span>
            </div>
          ))}
        </div>
      );

    default:
      return null;
  }
}

export default function WorksheetPage() {
  const { level, type } = useParams<{ level: string; type: string }>();
  const lvl = Number(level) as 1 | 2 | 3;
  const def = getWorksheet(lvl, type || '');
  const [seed, setSeed] = useState(0);

  const items = useMemo(
    () => (def ? generateWorksheet(def.type) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [def, seed],
  );

  useEffect(() => {
    if (def) document.title = `${def.titleAr} — ${LEVEL_LABEL[lvl].ar}`;
  }, [def, lvl]);

  if (!def || !items) {
    return (
      <div className="p-6 text-center text-slate-500" dir="rtl">
        الورقة غير موجودة. <Link to="/resources" className="text-orange-600 font-bold">رجوع</Link>
      </div>
    );
  }

  const sub = SUBJECT_LABEL[def.subject];

  return (
    <div className="max-w-4xl mx-auto" dir="rtl">
      {/* Screen toolbar */}
      <div className="print:hidden flex items-center justify-between mb-4">
        <Link to="/resources" className="flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-800">
          <ArrowRight className="w-4 h-4 rotate-180" /> رجوع إلى الموارد
        </Link>
        <div className="flex gap-2">
          <button
            onClick={() => setSeed((s) => s + 1)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            🔄 أرقام جديدة
          </button>
          <button
            onClick={() => window.print()}
            className="slush-btn !py-2 text-xs cursor-pointer"
          >
            <Printer className="w-4 h-4" /> طباعة A4
          </button>
        </div>
      </div>

      {/* A4 sheet */}
      <div className="print-sheet bg-white rounded-2xl shadow-sm border border-slate-200/80 p-8 sm:p-10 print:rounded-none print:shadow-none print:border-0">
        {/* Header */}
        <header className="flex items-start justify-between border-b-2 border-slate-800 pb-3 mb-2">
          <div className="text-xs text-slate-600 leading-relaxed">
            <p className="font-extrabold text-slate-900 text-sm">الجمهورية التونسية — وزارة التربية</p>
            <p>مدرسة: …………………………………</p>
            <p>الاسم: ……………………………… التاريخ: …………</p>
          </div>
          <div className="text-left text-xs text-slate-600 leading-relaxed">
            <p className="font-extrabold text-slate-900 text-sm" dir="ltr">République Tunisienne</p>
            <p dir="ltr">École: …………………………………</p>
            <p dir="ltr">Nom: ………………………… Date: …………</p>
          </div>
        </header>

        {/* Title block */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">{def.titleAr}</h1>
            <p className="text-[11px] text-slate-500">
              {LEVEL_LABEL[lvl].ar} · {sub.ar} · الثلاثي الأول · {def.skillAr}
            </p>
          </div>
          <div className="text-left">
            <h2 className="text-sm font-bold text-slate-700" dir="ltr">{def.titleFr}</h2>
            <p className="text-[10px] text-slate-400" dir="ltr">
              {LEVEL_LABEL[lvl].fr} · {sub.fr} · Trimestre 1
            </p>
          </div>
        </div>

        {/* Instructions */}
        <div className="mb-6 space-y-1">
          <p className="text-sm font-bold text-slate-700">📌 {def.insAr}</p>
          <p className="text-xs text-slate-500" dir="ltr">✏️ {def.insFr}</p>
        </div>

        {/* Exercise body */}
        <Body items={items} />

        {/* Footer */}
        <footer className="mt-10 pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
          <span>مدرسة النهضة الخاصة — سيدي بوزيد · Complexe La Providence — Sidi Bouzid</span>
          <span dir="ltr">Trimestre 1 · {LEVEL_LABEL[lvl].fr}</span>
        </footer>
      </div>
    </div>
  );
}
