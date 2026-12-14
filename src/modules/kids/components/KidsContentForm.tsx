import { useState } from 'react';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import type {
  KidsContentPayload,
  KidsContentType,
  KidsGameQuestion,
  KidsLevel,
} from '../types';

export interface KidsContentFormInitial {
  type: KidsContentType;
  level: KidsLevel;
  title: string;
  skill: string;
  theme: string;
  is_active: boolean;
  content_json: unknown;
}

interface KidsContentFormProps {
  initial?: KidsContentFormInitial | null;
  submitting: boolean;
  submitLabel: string;
  serverError?: string | null;
  defaultActive?: boolean;
  onSubmit: (payload: KidsContentPayload) => Promise<void> | void;
  onCancel: () => void;
}

interface EditableQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const LEVELS: KidsLevel[] = [1, 2, 3, 4, 5, 6];

function createEmptyQuestion(idx: number): EditableQuestion {
  return {
    id: `q-${idx + 1}`,
    prompt: '',
    options: ['', '', ''],
    correctIndex: 0,
    explanation: '',
  };
}

function parseInitialJson(contentJson: unknown): { text: string; questions: EditableQuestion[] } {
  let obj: Record<string, unknown> | null = null;
  if (typeof contentJson === 'string') {
    try {
      const parsed: unknown = JSON.parse(contentJson);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        obj = parsed as Record<string, unknown>;
      }
    } catch {
      obj = null;
    }
  } else if (contentJson && typeof contentJson === 'object' && !Array.isArray(contentJson)) {
    obj = contentJson as Record<string, unknown>;
  }

  const text = typeof obj?.text === 'string' ? obj.text : '';
  const rawQuestions = Array.isArray(obj?.questions) ? obj.questions : [];
  const questions: EditableQuestion[] = rawQuestions
    .filter((q): q is Record<string, unknown> => Boolean(q) && typeof q === 'object')
    .map((q, idx) => {
      const optsRaw = Array.isArray(q.options) ? q.options.map((o) => String(o ?? '')) : ['', '', ''];
      const options = optsRaw.length >= 3 && optsRaw.length <= 4 ? optsRaw : ['', '', ''];
      const rawIdx =
        typeof q.correctIndex === 'number'
          ? q.correctIndex
          : typeof q.correct_index === 'number'
            ? q.correct_index
            : 0;
      const correctIndex = rawIdx >= 0 && rawIdx < options.length ? rawIdx : 0;
      return {
        id: typeof q.id === 'string' && q.id.trim() ? q.id : `q-${idx + 1}`,
        prompt: typeof q.prompt === 'string' ? q.prompt : '',
        options,
        correctIndex,
        explanation: typeof q.explanation === 'string' ? q.explanation : '',
      };
    });

  while (questions.length < 5) {
    questions.push(createEmptyQuestion(questions.length));
  }

  return { text, questions };
}

export function KidsContentForm({
  initial,
  submitting,
  submitLabel,
  serverError,
  defaultActive = true,
  onSubmit,
  onCancel,
}: KidsContentFormProps) {
  const parsed = parseInitialJson(initial?.content_json);

  const [type, setType] = useState<KidsContentType>(initial?.type === 'story' ? 'story' : 'game');
  const [level, setLevel] = useState<KidsLevel>(initial?.level ?? 1);
  const [title, setTitle] = useState<string>(initial?.title ?? '');
  const [skill, setSkill] = useState<string>(initial?.skill ?? '');
  const [theme, setTheme] = useState<string>(initial?.theme ?? '');
  const [storyText, setStoryText] = useState<string>(parsed.text);
  const [isActive, setIsActive] = useState<boolean>(initial ? initial.is_active : defaultActive);
  const [questions, setQuestions] = useState<EditableQuestion[]>(parsed.questions);
  const [validationError, setValidationError] = useState<string | null>(null);

  const updateQuestion = (idx: number, patch: Partial<EditableQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIdx: number, optIdx: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOptions = q.options.map((opt, oi) => (oi === optIdx ? value : opt));
        return { ...q, options: nextOptions };
      })
    );
  };

  const addOption = (qIdx: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length >= 4) return q;
        return { ...q, options: [...q.options, ''] };
      })
    );
  };

  const removeOption = (qIdx: number, optIdx: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length <= 3) return q;
        const nextOptions = q.options.filter((_, oi) => oi !== optIdx);
        const nextCorrect = q.correctIndex >= nextOptions.length ? 0 : q.correctIndex;
        return { ...q, options: nextOptions, correctIndex: nextCorrect };
      })
    );
  };

  const addQuestion = () => {
    setQuestions((prev) => [...prev, createEmptyQuestion(prev.length)]);
  };

  const removeQuestion = (idx: number) => {
    if (questions.length <= 5) return;
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const validateAndBuild = (): KidsContentPayload | null => {
    if (type !== 'game' && type !== 'story') {
      setValidationError('نوع المحتوى المسموح هو لعبة أو قصة فقط');
      return null;
    }
    if (!title.trim()) {
      setValidationError('يرجى إدخال عنوان المحتوى');
      return null;
    }
    if (!LEVELS.includes(level)) {
      setValidationError('المستوى يجب أن يكون بين 1 و6');
      return null;
    }
    if (type === 'game' && !skill.trim()) {
      setValidationError('حقل المهارة مطلوب للألعاب');
      return null;
    }
    if (type === 'story') {
      if (!theme.trim()) {
        setValidationError('موضوع القصة مطلوب');
        return null;
      }
      if (!storyText.trim()) {
        setValidationError('نص القصة مطلوب');
        return null;
      }
    }
    if (questions.length < 5) {
      setValidationError('يجب إدخال 5 أسئلة على الأقل');
      return null;
    }

    const cleanedQuestions: KidsGameQuestion[] = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt.trim()) {
        setValidationError(`يرجى إدخال نص السؤال رقم ${i + 1}`);
        return null;
      }
      if (q.options.length < 3 || q.options.length > 4) {
        setValidationError(`السؤال رقم ${i + 1} يجب أن يحتوي على 3 أو 4 خيارات`);
        return null;
      }
      const trimmedOptions = q.options.map((opt) => opt.trim());
      if (trimmedOptions.some((opt) => !opt)) {
        setValidationError(`توجد خيارات فارغة في السؤال رقم ${i + 1}`);
        return null;
      }
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= trimmedOptions.length) {
        setValidationError(`يرجى تحديد الإجابة الصحيحة في السؤال رقم ${i + 1}`);
        return null;
      }
      if (!q.explanation.trim()) {
        setValidationError(`يرجى إدخال التوضيح للسؤال رقم ${i + 1}`);
        return null;
      }
      cleanedQuestions.push({
        id: q.id.trim() || `q-${i + 1}`,
        prompt: q.prompt.trim(),
        options: trimmedOptions,
        correctIndex: q.correctIndex,
        explanation: q.explanation.trim(),
      });
    }

    setValidationError(null);

    if (type === 'story') {
      return {
        type: 'story',
        level,
        title: title.trim(),
        skill: skill.trim() || theme.trim() || 'فهم المقروء',
        theme: theme.trim(),
        is_active: isActive,
        content_json: {
          text: storyText.trim(),
          questions: cleanedQuestions,
        },
      };
    }

    return {
      type: 'game',
      level,
      title: title.trim(),
      skill: skill.trim(),
      theme: null,
      is_active: isActive,
      content_json: {
        questions: cleanedQuestions,
      },
    };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload = validateAndBuild();
    if (!payload) return;
    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" dir="rtl">
      {(validationError || serverError) && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError || serverError}</span>
        </div>
      )}

      {/* Type + Level + Status */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
            نوع المحتوى:
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value === 'story' ? 'story' : 'game')}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
          >
            <option value="game">لعبة تعليمية</option>
            <option value="story">قصة تفاعلية</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
            المستوى الدراسي:
          </label>
          <select
            value={level}
            onChange={(e) => setLevel(Number(e.target.value) as KidsLevel)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
          >
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                السنة {lvl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
            الحالة:
          </label>
          <select
            value={isActive ? '1' : '0'}
            onChange={(e) => setIsActive(e.target.value === '1')}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
          >
            <option value="1">منشور (published)</option>
            <option value="0">مسوّدة (draft)</option>
          </select>
        </div>
      </div>

      {/* Title + Skill/Theme */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
            العنوان:
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === 'game' ? 'مثال: لنكتشف الحروف' : 'مثال: حديقة المدرسة'}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          />
        </div>

        {type === 'game' ? (
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              المهارة المستهدفة (مطلوب):
            </label>
            <input
              type="text"
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              placeholder="مثال: تمييز الحروف، الجمع البسيط"
              className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              موضوع القصة (مطلوب):
            </label>
            <input
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="مثال: التعاون، الصدق، المحافظة على البيئة"
              className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            />
          </div>
        )}
      </div>

      {/* Story text */}
      {type === 'story' && (
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
            نص القصة:
          </label>
          <textarea
            rows={5}
            value={storyText}
            onChange={(e) => setStoryText(e.target.value)}
            placeholder="اكتب نص القصة هنا..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs leading-6"
          />
        </div>
      )}

      {/* Questions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-black text-slate-800 dark:text-white">
            الأسئلة ({questions.length} — الحد الأدنى 5 أسئلة)
          </h4>
          <button
            type="button"
            onClick={addQuestion}
            className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة سؤال</span>
          </button>
        </div>

        <div className="space-y-3">
          {questions.map((q, qIdx) => (
            <div
              key={`${q.id}-${qIdx}`}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-indigo-700 dark:text-indigo-300">
                  السؤال {qIdx + 1}
                </span>
                {questions.length > 5 && (
                  <button
                    type="button"
                    onClick={() => removeQuestion(qIdx)}
                    className="text-rose-600 dark:text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  نص السؤال:
                </label>
                <input
                  type="text"
                  value={q.prompt}
                  onChange={(e) => updateQuestion(qIdx, { prompt: e.target.value })}
                  placeholder="أدخل نص السؤال..."
                  className="w-full p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    الخيارات ({q.options.length} من 3–4) — اختر الإجابة الصحيحة:
                  </span>
                  {q.options.length < 4 && (
                    <button
                      type="button"
                      onClick={() => addOption(qIdx)}
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                    >
                      + إضافة خيار رابع
                    </button>
                  )}
                </div>

                {q.options.map((opt, optIdx) => (
                  <div key={`q-${qIdx}-opt-${optIdx}`} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${qIdx}`}
                      checked={q.correctIndex === optIdx}
                      onChange={() => updateQuestion(qIdx, { correctIndex: optIdx })}
                      aria-label={`الإجابة الصحيحة للسؤال ${qIdx + 1} خيار ${optIdx + 1}`}
                      className="accent-emerald-600"
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                      placeholder={`الخيار ${optIdx + 1}`}
                      className="flex-1 p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                    {q.options.length > 3 && (
                      <button
                        type="button"
                        onClick={() => removeOption(qIdx, optIdx)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        aria-label="حذف الخيار"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  توضيح الإجابة:
                </label>
                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                  placeholder="اشرح لماذا هذه الإجابة صحيحة..."
                  className="w-full p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
        >
          إلغاء
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
        >
          {submitting ? 'جارٍ الحفظ...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
