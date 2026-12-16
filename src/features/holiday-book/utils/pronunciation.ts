/**
 * قاموس النطق وتطبيع الأرقام للنطق العربي الفصيح الواضح (للسنة الأولى — تونس).
 * يُستخدم للـ TTS فقط ولا يغيّر أي نص أو رقم معروض بصرياً في الواجهة.
 */

const ONES_AR: Record<number, string> = {
  0: 'صفر',
  1: 'واحد',
  2: 'اثنان',
  3: 'ثلاثة',
  4: 'أربعة',
  5: 'خمسة',
  6: 'ستة',
  7: 'سبعة',
  8: 'ثمانية',
  9: 'تسعة',
  10: 'عشرة',
};

const TEENS_AR: Record<number, string> = {
  11: 'أحد عشر',
  12: 'اثنا عشر',
  13: 'ثلاثة عشر',
  14: 'أربعة عشر',
  15: 'خمسة عشر',
  16: 'ستة عشر',
  17: 'سبعة عشر',
  18: 'ثمانية عشر',
  19: 'تسعة عشر',
};

const TENS_AR: Record<number, string> = {
  20: 'عشرون',
  30: 'ثلاثون',
  40: 'أربعون',
  50: 'خمسون',
  60: 'ستون',
  70: 'سبعون',
  80: 'ثمانون',
  90: 'تسعون',
};

/**
 * تحويل رقم صحيح (0..1000) إلى كلمة عربية فصحى واضحة لتجنّب نطق الأرقام بالإنجليزية.
 */
export function numberToArabicWords(n: number): string {
  if (!Number.isFinite(n)) return '';
  const abs = Math.floor(Math.abs(n));
  const prefix = n < 0 ? 'ناقص ' : '';

  if (abs <= 10) return prefix + ONES_AR[abs];
  if (abs <= 19) return prefix + TEENS_AR[abs];
  if (abs < 100) {
    const tens = Math.floor(abs / 10) * 10;
    const ones = abs % 10;
    if (ones === 0) return prefix + TENS_AR[tens];
    return `${prefix}${ONES_AR[ones]} و${TENS_AR[tens]}`;
  }
  if (abs === 100) return `${prefix}مائة`;
  if (abs === 200) return `${prefix}مائتان`;
  if (abs < 1000) {
    const hundreds = Math.floor(abs / 100);
    const rem = abs % 100;
    const hWord =
      hundreds === 1
        ? 'مائة'
        : hundreds === 2
          ? 'مائتان'
          : `${ONES_AR[hundreds]} مائة`;
    return rem === 0 ? prefix + hWord : `${prefix}${hWord} و${numberToArabicWords(rem)}`;
  }
  if (abs === 1000) return `${prefix}ألف`;
  return String(n);
}

/**
 * قاموس تشكيل للكلمات المتكررة لتحسين نطق العربية الفصحى دون تعديل النص المعروض.
 */
const PRONUNCIATION_DICTIONARY: Array<[RegExp, string]> = [
  [/العطلة/g, 'العُطلة'],
  [/المتحف/g, 'المَتحف'],
  [/الرسم/g, 'الرَسم'],
  [/الحساب/g, 'الحِساب'],
  [/العدد/g, 'العَدَد'],
  [/أكبر/g, 'أكبَر'],
  [/أصغر/g, 'أصغَر'],
  [/متساويتان/g, 'مُتَساوِيَتان'],
  [/المجموعة/g, 'المَجموعَة'],
  [/السلوك/g, 'السُّلوك'],
  [/الذهني/g, 'الذِّهني'],
  [/التلميذ/g, 'التِّلميذ'],
];

function normalizeArabicIndicToLatin(text: string): string {
  return text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/**
 * تجهيز جملة واحدة للنطق:
 * 1) تحويل النسب مثل 10/10 إلى «عشرة من عشرة».
 * 2) تحويل الرموز الحسابية إلى كلمات عربية.
 * 3) تحويل الأرقام 0-9 إلى كلمات عربية.
 * 4) تطبيق قاموس التشكيل.
 * 5) إزالة الإيموجي والرموز غير المنطوقة.
 */
export function prepareTextForArabicSpeech(rawText: string): string {
  let text = normalizeArabicIndicToLatin(rawText);

  // النسب مثل 10/10 أو 8/10 -> «عشرة من عشرة»
  text = text.replace(/(\d+)\s*\/\s*(\d+)/g, (_m, a: string, b: string) => {
    return `${numberToArabicWords(Number(a))} من ${numberToArabicWords(Number(b))}`;
  });

  // العمليات الحسابية البسيطة
  text = text
    .replace(/\s*\+\s*/g, ' زائد ')
    .replace(/\s*[−–]\s*/g, ' ناقص ')
    .replace(/(\d+)\s*-\s*(\d+)/g, '$1 ناقص $2')
    .replace(/\s*=\s*/g, ' يساوي ')
    .replace(/\s*×\s*/g, ' ضرب ');

  // استبدال الأرقام المتبقية بكلمات عربية
  text = text.replace(/\d+/g, (digits) => numberToArabicWords(Number(digits)));

  // تطبيق قاموس النطق الفصيح
  for (const [pattern, replacement] of PRONUNCIATION_DICTIONARY) {
    text = text.replace(pattern, replacement);
  }

  // إزالة الإيموجي والرموز وعلامات الترقيم الزائدة دون قطع الكلمات
  text = text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}]/gu, ' ')
    .replace(/[«»"'()[\]{}_*#@~`|\\/<>^$%&•·—–\-.,!؟?؛:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return text;
}

/**
 * تقسيم النص إلى جمل منطوقة عند (. ! ? ؟ ؛ :) دون قطع الكلمات ودون قراءة الرموز.
 */
export function splitIntoSpeechSegments(rawText: string): string[] {
  const normalized = normalizeArabicIndicToLatin(rawText).trim();
  if (!normalized) return [];

  const rawParts = normalized.split(/[.!?؟؛:]+/);
  const segments: string[] = [];

  for (const part of rawParts) {
    const clean = prepareTextForArabicSpeech(part);
    if (clean.length > 0) {
      segments.push(clean);
    }
  }

  return segments;
}

/**
 * صياغة خيار واحد للنطق: «الخيار واحد: ...»، «الخيار اثنان: ...»
 */
export function formatChoiceForSpeech(zeroBasedIndex: number, choiceText: string): string {
  const numWord = numberToArabicWords(zeroBasedIndex + 1);
  const cleanChoice = prepareTextForArabicSpeech(choiceText);
  return cleanChoice ? `الخيار ${numWord} ${cleanChoice}` : `الخيار ${numWord}`;
}
