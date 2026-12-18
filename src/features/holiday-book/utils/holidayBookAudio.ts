// ---------------------------------------------------------------------------
// المصدر الوحيد لقاعدة تسمية ملفات أسئلة الكتاب المدرسي بصيغة MP3 (human voice).
//
// القاعدة (تُطبَّق في ثلاث مواضع، بدون تكرار منطق):
//   الملف:  q_<lessonKey>_<nn>.mp3   داخل /audio/holiday-book/questions/
//   حيث nn = آخر جزء من معرّف السؤال بعد آخر شرطة، أي id.split("-")[-1]
//
// المرايا (mirrors) لهذه القاعدة:
//   - سكريبت التوليد:  generate_holiday_mp3s.py  (نفس القاعدة + نفس المجلد)
//   - سكريبت الفحص:     verify_holiday_book_question_voice_flow.py
//   - صفحة الويب:       src/features/holiday-book/pages/HolidayBookPage.tsx
//
// ملاحظة: قد يختلف lessonKey عن بادئة المعرّف (مثلاً hb-compare-33 →
// lessonKey "numbers45")، لذلك لا تُشتقّ الأسماء من id بل من الحقلين معاً.
// ---------------------------------------------------------------------------

export const HOLIDAY_QUESTIONS_DIR = '/audio/holiday-book/questions';

export interface HolidayQuestionRef {
  /** مفتاح الدرس — يُخترن من الحقل lessonKey وليس من معرّف السؤال */
  lessonKey: string;
  /** معرّف السؤال الكامل، مثال: "hb-compare-33" */
  id: string;
}

/** اسم ملف MP3 لسؤال واحد: q_<lessonKey>_<nn>.mp3 */
export function questionMp3Filename(q: HolidayQuestionRef): string {
  const nn = q.id.split('-').pop() ?? '';
  return `q_${q.lessonKey}_${nn}.mp3`;
}

/** المسار الكامل لمقطع صوت السؤال داخل المجلد العام: /audio/holiday-book/questions/q_... */
export function questionMp3Url(q: HolidayQuestionRef): string {
  return `${HOLIDAY_QUESTIONS_DIR}/${questionMp3Filename(q)}`;
}
