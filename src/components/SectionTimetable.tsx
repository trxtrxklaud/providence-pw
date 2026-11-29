import { useState } from 'react';
import { CalendarDays, Download } from 'lucide-react';
import {
  findShared,
  listShared,
  saveShared,
  decodeShare,
  slotKind,
  sectionKey,
  type StudioTable,
} from '../lib/timetableStudio';

const inkFor = (bg: string) =>
  ['#000000', '#5c4ade', '#fb4903'].includes((bg || '').toLowerCase())
    ? '#ffffff'
    : '#000000';

/** عرض جدول القسم المستورد (مطابقة تلقائية حسب المستوى والقسم). */
export function SectionTimetableView({
  level,
  section,
}: {
  level: string | null | undefined;
  section: string | null | undefined;
}) {
  const t = findShared(level, section);
  if (!t) return null;
  const byId = Object.fromEntries(t.subjects.map((s) => [s.id, s]));

  return (
    <div className="slush-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-black text-white border border-black flex items-center justify-center">
          <CalendarDays className="w-4 h-4" />
        </div>
        <div className="flex-1">
          <h3 className="font-black text-sm text-black">جدول الحصص — {t.title}</h3>
          <p className="text-[11px] text-black/50 font-bold">من إدارة المدرسة · محفوظ في جهازك</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm border-collapse">
          <thead>
            <tr>
              <th className="p-1.5 text-right text-[11px] font-black">اليوم</th>
              {t.slots.map((s, i) => (
                <th key={i} className="p-1.5 text-center text-[10px] font-black border border-black bg-neutral-100" dir="ltr">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.days.map((d, di) => (
              <tr key={d}>
                <td className="p-1.5 font-black text-[11px] bg-black text-white border border-black whitespace-nowrap">
                  {d}
                </td>
                {t.slots.map((s, si) => {
                  const k = slotKind(s, t.endTime ?? '17:00');
                  if (k === 'break')
                    return (
                      <td key={si} className="p-0.5 border border-black/20">
                        <div className="rounded-lg bg-neutral-100 text-[10px] font-black text-center py-2 text-black/50">🍽️</div>
                      </td>
                    );
                  if (k === 'off')
                    return (
                      <td key={si} className="p-0.5 border border-black/20">
                        <div className="rounded-lg bg-neutral-200/60 text-[10px] text-center py-2 text-black/30">—</div>
                      </td>
                    );
                  const sub = byId[t.grid[di]?.[si] ?? ''];
                  return (
                    <td key={si} className="p-0.5 border border-black/20">
                      <div
                        className="rounded-lg border border-black text-[10px] font-black text-center px-1 py-2"
                        style={{ background: sub ? sub.color : '#fff', color: sub ? inkFor(sub.color) : '#cbd5e1' }}
                      >
                        {sub ? sub.name : '—'}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** صندوق لصق كود المشاركة وحفظه في الجهاز. */
export function ImportTimetableBox({ onImported }: { onImported?: () => void }) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [count, setCount] = useState(() => listShared().length);

  const doImport = () => {
    if (!code.trim()) {
      setMsg('الصق كود المشاركة أولاً');
      return;
    }
    try {
      const t: StudioTable = decodeShare(code);
      const all = saveShared(t);
      setCount(all.length);
      setCode('');
      setMsg(`تم حفظ جدول «${t.title}» ✅ — المفتاح: ${sectionKey(t.level, t.section) || 'عام'}`);
      onImported?.();
    } catch {
      setMsg('الكود غير صالح — تأكد من نسخه كاملاً');
    }
  };

  return (
    <div className="slush-card p-4 space-y-2">
      <p className="text-xs font-black text-black flex items-center gap-1.5">
        <Download className="w-4 h-4" /> استيراد جدول بكود ({count} محفوظ)
      </p>
      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="الصق كود المشاركة الذي أرسلته الإدارة هنا…"
        rows={2}
        dir="ltr"
        className="w-full px-3 py-2 rounded-xl border border-black bg-white text-[11px] font-mono outline-none resize-none"
      />
      <button onClick={doImport} className="slush-btn w-full !py-2 text-xs">
        حفظ الجدول في جهازي
      </button>
      {msg && <p className="text-[11px] font-black text-black text-center">{msg}</p>}
    </div>
  );
}
