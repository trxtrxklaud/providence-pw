import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Shuffle,
  Save,
  Printer,
  Plus,
  Trash2,
  X,
  FolderOpen,
  Clock,
} from 'lucide-react';
import {
  WEEK_DAYS,
  DEFAULT_SLOTS,
  DEFAULT_SUBJECTS,
  PALETTE,
  DAY_ENDS,
  slotKind,
  encodeShare,
  autoFill,
  listTables,
  saveTable,
  deleteTable,
  newId,
  type DayEnd,
  type StudioSubject,
  type StudioGrid,
  type StudioTable,
} from '../../lib/timetableStudio';
import EmptyState from '../../components/EmptyState';

/** لون النص المناسب فوق لون الخلية. */
const inkFor = (bg: string) =>
  ['#000000', '#5c4ade', '#fb4903'].includes(bg.toLowerCase())
    ? '#ffffff'
    : '#000000';

const uid = () =>
  `s-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;

export default function TimetableStudioPage() {
  const [title, setTitle] = useState('السنة الثالثة — أ');
  const [level, setLevel] = useState('السنة الثالثة');
  const [section, setSection] = useState('أ');
  const [endTime, setEndTime] = useState<DayEnd>('17:00');
  const [activeDays, setActiveDays] = useState<boolean[]>(Array(6).fill(true));
  const [slots, setSlots] = useState<string[]>(DEFAULT_SLOTS);
  const [subjects, setSubjects] = useState<StudioSubject[]>(DEFAULT_SUBJECTS);
  const [grid, setGrid] = useState<StudioGrid>([]);
  const [unplaced, setUnplaced] = useState<{ subjectId: string; count: number }[]>([]);
  const [filled, setFilled] = useState(false);
  const [editing, setEditing] = useState<{ d: number; s: number } | null>(null);
  const [saved, setSaved] = useState<StudioTable[]>(() => listTables());
  const [msg, setMsg] = useState<string | null>(null);
  const restoredRef = useRef(false);

  // استعادة المسودة المحفوظة تلقائياً (مرة واحدة عند الفتح)
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    try {
      const raw = localStorage.getItem('providence_studio_draft');
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!d || !Array.isArray(d.slots)) return;
      if (typeof d.title === 'string') setTitle(d.title);
      if (typeof d.level === 'string') setLevel(d.level);
      if (typeof d.section === 'string') setSection(d.section);
      if (d.endTime) setEndTime(d.endTime);
      if (Array.isArray(d.activeDays)) setActiveDays(d.activeDays.slice(0, 6));
      setSlots(d.slots);
      if (Array.isArray(d.subjects)) setSubjects(d.subjects);
      if (Array.isArray(d.grid)) {
        setGrid(d.grid);
        setFilled(d.grid.length > 0);
      }
      setMsg('تمت استعادة مسودتك المحفوظة تلقائياً 💾');
    } catch {
      // تجاهل
    }
  }, []);

  // حفظ تلقائي لكل تغيير (مسودة) — أي تعديل يتخزن فوراً
  const firstSaveRef = useRef(true);
  useEffect(() => {
    if (firstSaveRef.current) {
      firstSaveRef.current = false;
      return;
    }
    try {
      localStorage.setItem(
        'providence_studio_draft',
        JSON.stringify({ title, level, section, endTime, activeDays, slots, subjects, grid }),
      );
    } catch {
      // تجاهل
    }
  }, [title, level, section, endTime, activeDays, slots, subjects, grid]);

  const days = useMemo(
    () => WEEK_DAYS.filter((_, i) => activeDays[i]),
    [activeDays],
  );
  const byId = useMemo(
    () => Object.fromEntries(subjects.map((s) => [s.id, s])),
    [subjects],
  );
  const totalHours = subjects.reduce((a, s) => a + (Number(s.hours) || 0), 0);
  const kindAt = (si: number) => slotKind(slots[si], endTime);
  const teachingSlots = slots.filter((_, i) => kindAt(i) === 'teach').length;
  const capacity = days.length * teachingSlots;

  const doFill = (seed?: number) => {
    const { grid: g, unplaced: u } = autoFill(
      subjects,
      days.length,
      slots.length,
      seed ?? Math.floor(Math.random() * 100000),
      kindAt,
    );
    setGrid(g);
    setUnplaced(u);
    setFilled(true);
    setMsg(
      u.length === 0
        ? 'تمت التعبئة الذكية بنجاح ✅'
        : `تمت التعبئة مع ${u.reduce((a, x) => a + x.count, 0)} حصة متبقية (وسّع الأيام أو خفّض الساعات)`,
    );
  };

  const setCell = (subjectId: string | null) => {
    if (!editing) return;
    setGrid((g) => {
      const next = g.map((row) => [...row]);
      // أعد بناء الشبكة بطول الأيام/الحصص الحالي إن لزم
      while (next.length < days.length) next.push(Array(slots.length).fill(null));
      next[editing.d][editing.s] = subjectId;
      return next;
    });
    setEditing(null);
  };

  const handleSave = () => {
    if (!title.trim()) {
      setMsg('أدخل عنواناً للجدول أولاً (مثال: السنة الثالثة — أ)');
      return;
    }
    const t: StudioTable = {
      id: newId(),
      title: title.trim(),
      endTime,
      level: level.trim(),
      section: section.trim(),
      days,
      slots,
      subjects,
      grid,
      updatedAt: new Date().toISOString(),
    };
    saveTable(t);
    setSaved(listTables());
    setMsg('تم حفظ الجدول في التطبيق ✅');
  };

  const handleLoad = (t: StudioTable) => {
    setTitle(t.title);
    setLevel(t.level ?? '');
    setSection(t.section ?? '');
    setEndTime(t.endTime ?? '17:00');
    setSlots(t.slots);
    setSubjects(t.subjects);
    setGrid(t.grid);
    setUnplaced([]);
    setFilled(t.grid.length > 0);
    // أيام محفوظة → طابقها مع أيام الأسبوع
    setActiveDays(WEEK_DAYS.map((d) => t.days.includes(d)));
    setMsg(`تم فتح «${t.title}»`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateSubject = (id: string, patch: Partial<StudioSubject>) =>
    setSubjects((ss) => ss.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-24 md:pb-8" dir="rtl">
      {/* العنوان */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-black text-white border border-black flex items-center justify-center">
          <Bot className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-black text-black">استوديو الجداول</h1>
          <p className="text-xs text-black/60 font-bold">
            بوت تعبئة ذكية مجاني — يعمل دون إنترنت · {totalHours} حصة / {capacity} خلية
          </p>
        </div>
      </div>

      {msg && (
        <p className="text-xs font-black text-black bg-[#ffd731] border border-black rounded-full px-4 py-2 text-center">
          {msg}
        </p>
      )}

      {/* القسم */}
      <div className="slush-card p-4 space-y-3">
        <label className="block text-xs font-black text-black">عنوان الجدول (القسم)</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: السنة الثالثة — أ"
          className="w-full px-4 py-2.5 rounded-2xl border border-black bg-white text-sm font-bold outline-none focus:ring-2 focus:ring-[#4da2ff]/40"
        />
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-black text-black mb-1.5">المستوى (للمطابقة)</label>
            <input
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              placeholder="مثال: السنة الثالثة"
              className="w-full px-4 py-2.5 rounded-2xl border border-black bg-white text-sm font-bold outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-black text-black mb-1.5">القسم (للمطابقة)</label>
            <input
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="مثال: أ"
              className="w-full px-4 py-2.5 rounded-2xl border border-black bg-white text-sm font-bold outline-none"
            />
          </div>
        </div>
        <p className="text-[11px] text-black/50 font-bold">
          🔗 المطابقة تلقائية: يظهر الجدول في حساب الولي حسب قسم ابنه والمعلم حسب أقسامه
        </p>
        <div>
          <p className="text-xs font-black text-black mb-2">نهاية دوام القسم</p>
          <div className="grid grid-cols-3 gap-2">
            {DAY_ENDS.map((o) => (
              <button
                key={o.value}
                onClick={() => setEndTime(o.value)}
                className={`py-2.5 rounded-full border border-black text-xs font-black cursor-pointer transition-all ${
                  endTime === o.value ? 'bg-black text-white' : 'bg-white text-black hover:bg-neutral-100'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-black text-black mb-2">أيام الدراسة</p>
          <div className="flex flex-wrap gap-2">
            {WEEK_DAYS.map((d, i) => (
              <button
                key={d}
                onClick={() => setActiveDays((a) => a.map((v, j) => (j === i ? !v : v)))}
                className={`px-3.5 py-2 rounded-full border border-black text-xs font-black cursor-pointer transition-all ${
                  activeDays[i] ? 'bg-black text-white' : 'bg-white text-black/40'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-black text-black">الحصص اليومية ({slots.length})</p>
            <div className="flex gap-1.5">
              <button
                onClick={() => slots.length > 3 && setSlots((s) => s.slice(0, -1))}
                className="w-8 h-8 rounded-full border border-black bg-white font-black cursor-pointer"
              >
                −
              </button>
              <button
                onClick={() => slots.length < 7 && setSlots((s) => [...s, ''])}
                className="w-8 h-8 rounded-full border border-black bg-black text-white font-black cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" dir="ltr">
            {slots.map((t, i) => (
              <input
                key={i}
                value={t}
                onChange={(e) => setSlots((s) => s.map((v, j) => (j === i ? e.target.value : v)))}
                placeholder={`الحصة ${i + 1}`}
                className="px-3 py-2 rounded-xl border border-black bg-white text-xs font-bold outline-none"
              />
            ))}
          </div>
          <p className="text-[11px] text-black/50 font-bold mt-1.5">
            💡 أي حصة تحمل كلمة «استراحة» تصبح عمود راحة مقفلًا يتخطاه البوت (الغداء 12:00 – 13:00 موجود افتراضيًا)
          </p>
        </div>
      </div>

      {/* المواد */}
      <div className="slush-card p-4 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-black text-black">المواد والساعات الأسبوعية</p>
          <button
            onClick={() =>
              setSubjects((s) => [...s, { id: uid(), name: 'مادة جديدة', hours: 1, color: '#ffffff' }])
            }
            className="flex items-center gap-1 text-[11px] font-black bg-black text-white rounded-full px-3 py-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={3} /> مادة
          </button>
        </div>
        {subjects.map((s) => (
          <div key={s.id} className="flex items-center gap-2">
            <div className="flex gap-1">
              {PALETTE.slice(0, 6).map((c) => (
                <button
                  key={c}
                  onClick={() => updateSubject(s.id, { color: c })}
                  aria-label={`لون ${c}`}
                  className={`w-5 h-5 rounded-full border border-black cursor-pointer ${s.color === c ? 'ring-2 ring-offset-1 ring-black' : ''}`}
                  style={{ background: c }}
                />
              ))}
            </div>
            <input
              value={s.name}
              onChange={(e) => updateSubject(s.id, { name: e.target.value })}
              className="flex-1 px-3 py-1.5 rounded-xl border border-black bg-white text-xs font-bold outline-none min-w-0"
            />
            <div className="flex items-center gap-1 flex-shrink-0" dir="ltr">
              <button
                onClick={() => updateSubject(s.id, { hours: Math.max(0, s.hours - 1) })}
                className="w-7 h-7 rounded-full border border-black bg-white font-black text-sm cursor-pointer"
              >
                −
              </button>
              <span className="w-6 text-center text-sm font-black">{s.hours}</span>
              <button
                onClick={() => updateSubject(s.id, { hours: Math.min(12, s.hours + 1) })}
                className="w-7 h-7 rounded-full border border-black bg-black text-white font-black text-sm cursor-pointer"
              >
                +
              </button>
            </div>
            <button
              onClick={() => setSubjects((ss) => ss.filter((x) => x.id !== s.id))}
              aria-label={`حذف ${s.name}`}
              className="text-black/40 hover:text-black cursor-pointer flex-shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* أزرار البوت */}
      <div className="flex gap-2">
        <button onClick={() => doFill()} className="slush-btn flex-1">
          <Bot className="w-4 h-4" /> تعبئة ذكية
        </button>
        {filled && (
          <button onClick={() => doFill()} className="slush-btn-outline flex-1">
            <Shuffle className="w-4 h-4" /> توزيع آخر
          </button>
        )}
      </div>

      {/* الشبكة */}
      {filled && grid.length > 0 && (
        <div className="slush-card p-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-right text-xs font-black">
                  <Clock className="w-4 h-4 inline" />
                </th>
                {slots.map((t, i) => (
                  <th key={i} className="p-2 text-center text-[10px] font-black border border-black bg-neutral-100" dir="ltr">
                    {t || `P${i + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d, di) => (
                <tr key={d}>
                  <td className="p-2 font-black text-xs bg-black text-white border border-black whitespace-nowrap">
                    {d}
                  </td>
                  {slots.map((_, si) => {
                    const kind = kindAt(si);
                    if (kind === 'break') {
                      return (
                        <td key={si} className="p-1 border border-black/20">
                          <div className="w-full min-h-[3rem] rounded-xl bg-neutral-100 border border-black/30 text-[11px] font-black px-1 py-1.5 flex items-center justify-center text-black/50">
                            🍽️ راحة
                          </div>
                        </td>
                      );
                    }
                    if (kind === 'off') {
                      return (
                        <td key={si} className="p-1 border border-black/20">
                          <div className="w-full min-h-[3rem] rounded-xl bg-neutral-200/60 border border-dashed border-black/20 text-[10px] font-black px-1 py-1.5 flex items-center justify-center text-black/30">
                            خارج الدوام
                          </div>
                        </td>
                      );
                    }
                    const sub = byId[grid[di]?.[si] ?? ''];
                    return (
                      <td key={si} className="p-1 border border-black/20">
                        <button
                          onClick={() => setEditing({ d: di, s: si })}
                          className="w-full min-h-[3rem] rounded-xl border text-[11px] font-black px-1 py-1.5 cursor-pointer transition-transform active:scale-95"
                          style={{
                            background: sub ? sub.color : '#fff',
                            color: sub ? inkFor(sub.color) : '#cbd5e1',
                            borderColor: '#000',
                            borderWidth: 1,
                          }}
                        >
                          {sub ? sub.name : '—'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-black/50 font-bold mt-2 text-center">
            انقر أي خلية لتغييرها يدويًا
          </p>
        </div>
      )}

      {unplaced.length > 0 && (
        <div className="bg-[#fb4903] text-white border border-black rounded-[20px] p-3 text-xs font-black text-center">
          حصص متبقية بلا مكان:{' '}
          {unplaced.map((u) => `${byId[u.subjectId]?.name ?? u.subjectId} (${u.count})`).join(' · ')}
        </div>
      )}

      {/* حفظ + مشاركة + طباعة */}
      {filled && (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <button onClick={handleSave} className="slush-btn flex-1">
              <Save className="w-4 h-4" /> حفظ في التطبيق
            </button>
            <button onClick={() => window.print()} className="slush-btn-outline flex-1">
              <Printer className="w-4 h-4" /> طباعة A4
            </button>
          </div>
          <button
            onClick={async () => {
              const t: StudioTable = {
                id: newId(),
                title: title.trim() || 'جدول',
                endTime,
                level: level.trim(),
                section: section.trim(),
                days,
                slots,
                subjects,
                grid,
                updatedAt: new Date().toISOString(),
              };
              const code = encodeShare(t);
              try {
                await navigator.clipboard.writeText(code);
                setMsg('تم نسخ كود المشاركة ✅ — أرسله للولي/المعلم ليلصقه في حسابه');
              } catch {
                setMsg('تعذّر النسخ التلقائي — انسخ الكود من النافذة');
                window.prompt('كود مشاركة الجدول (انسخه):', code);
              }
            }}
            className="slush-btn w-full"
          >
            🔗 نسخ كود المشاركة (للوالي والمعلم)
          </button>
        </div>
      )}

      {/* جداول محفوظة */}
      {saved.length > 0 && (
        <div className="slush-card p-4 space-y-2">
          <p className="text-xs font-black text-black flex items-center gap-1.5">
            <FolderOpen className="w-4 h-4" /> جداول محفوظة ({saved.length})
          </p>
          {saved.map((t) => (
            <div key={t.id} className="flex items-center gap-2 border border-black rounded-2xl px-3 py-2">
              <button onClick={() => handleLoad(t)} className="flex-1 text-right font-black text-sm cursor-pointer">
                {t.title}
              </button>
              <button
                onClick={() => {
                  deleteTable(t.id);
                  setSaved(listTables());
                }}
                aria-label={`حذف ${t.title}`}
                className="text-black/40 hover:text-black cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!filled && (
        <EmptyState
          icon="🤖"
          title="البوت جاهز"
          message="اضبط المواد والساعات ثم اضغط «تعبئة ذكية» ليوزع البوت الحصص على الأسبوع."
        />
      )}

      {/* نافذة اختيار المادة للخلية */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="slush-card w-full max-w-md p-4 space-y-2 max-h-[70vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="font-black text-sm">اختر مادة الخلية</p>
              <button onClick={() => setEditing(null)} aria-label="إغلاق" className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <button
              onClick={() => setCell(null)}
              className="w-full py-2.5 rounded-2xl border border-dashed border-black/40 text-xs font-black text-black/50 cursor-pointer"
            >
              خلية فارغة —
            </button>
            {subjects.map((s) => (
              <button
                key={s.id}
                onClick={() => setCell(s.id)}
                className="w-full py-2.5 rounded-2xl border border-black text-sm font-black cursor-pointer"
                style={{ background: s.color, color: inkFor(s.color) }}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* نسخة الطباعة */}
      {filled && (
        <div className="print-timetable hidden print:block" dir="rtl">
          <h1 className="text-xl font-black text-center">جدول الحصص — {title}</h1>
          <p className="text-xs text-center">مركّب العناية الخاصّ — سيدي بوزيد</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12, fontSize: 12 }}>
            <thead>
              <tr>
                <th style={{ border: '1px solid #000', padding: 6 }}>اليوم</th>
                {slots.map((t, i) => (
                  <th key={i} style={{ border: '1px solid #000', padding: 6 }} dir="ltr">
                    {t || `P${i + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d, di) => (
                <tr key={d}>
                  <td style={{ border: '1px solid #000', padding: 6, fontWeight: 800 }}>{d}</td>
                  {slots.map((t, si) => {
                    const k = slotKind(t, endTime);
                    return (
                      <td key={si} style={{ border: '1px solid #000', padding: 6, textAlign: 'center' }}>
                        {k === 'break' ? 'استراحة' : k === 'off' ? '' : (byId[grid[di]?.[si] ?? '']?.name ?? '')}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
