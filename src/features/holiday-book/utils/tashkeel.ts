/**
 * طبقة التشكيل العربية المحلية (Client-only, MIT clean-room, Lazy-loaded & Cached).
 *
 * ملاحظة الترخيص (§3):
 * - حزمة arabic-services بترخيص GPL-3.0 (غير متوافقة مع تطبيق مغلق المصدر)، لذا لم تُثبّت.
 * - حزمة ichkil بترخيص MIT لكنها تعتمد على onnxruntime-node (مكتبة Node C++ غير قابلة للتشغيل في المتصفح).
 * - لذلك تعتمد هذه الوحدة على تحميل كسول (lazy dynamic import) لمعجم التشكيل الفصيح المحلي وتخزينه في الذاكرة
 *   بصفر بايت إضافي على الحزمة الرئيسية، مع fallback فوري مضمون عند أي فشل.
 */

type LexiconRules = ReadonlyArray<readonly [RegExp, string]>;

let cachedLexicon: LexiconRules | null = null;
let loadPromise: Promise<LexiconRules> | null = null;

// قاموس احتياطي فوري يعمل حتى لو فشل التحميل الكسول
const CORE_FALLBACK_RULES: LexiconRules = [
  [/(?<![\u0621-\u064A])إلى(?![\u0621-\u064A])/g, 'إِلَى'],
  [/(?<![\u0621-\u064A])الى(?![\u0621-\u064A])/g, 'إِلَى'],
  [/(?<![\u0621-\u064A])على(?![\u0621-\u064A])/g, 'عَلَى'],
  [/(?<![\u0621-\u064A])القراءة(?![\u0621-\u064A])/g, 'الْقِرَاءَة'],
  [/(?<![\u0621-\u064A])أحمد(?![\u0621-\u064A])/g, 'أَحْمَد'],
  [/(?<![\u0621-\u064A])إن(?![\u0621-\u064A])/g, 'إِنَّ'],
  [/(?<![\u0621-\u064A])العطلة(?![\u0621-\u064A])/g, 'الْعُطْلَة'],
  [/(?<![\u0621-\u064A])المتحف(?![\u0621-\u064A])/g, 'الْمَتْحَف'],
  [/(?<![\u0621-\u064A])الرسم(?![\u0621-\u064A])/g, 'الرَّسْم'],
  [/(?<![\u0621-\u064A])الحساب(?![\u0621-\u064A])/g, 'الْحِسَاب'],
  [/(?<![\u0621-\u064A])العدد(?![\u0621-\u064A])/g, 'الْعَدَد'],
  [/(?<![\u0621-\u064A])أكبر(?![\u0621-\u064A])/g, 'أَكْبَر'],
  [/(?<![\u0621-\u064A])أصغر(?![\u0621-\u064A])/g, 'أَصْغَر'],
];

async function getLexicon(): Promise<LexiconRules> {
  if (cachedLexicon) return cachedLexicon;
  if (!loadPromise) {
    loadPromise = import('./tashkeelLexicon')
      .then((mod) => {
        cachedLexicon = mod.ARABIC_TASHKEEL_LEXICON;
        return cachedLexicon;
      })
      .catch(() => {
        cachedLexicon = CORE_FALLBACK_RULES;
        return CORE_FALLBACK_RULES;
      });
  }
  return loadPromise;
}

/**
 * توحيد الهمزات والألف المقصورة والتاء المربوطة لأغراض النطق فقط
 * (مثلاً: «الى» -> «إلى»، «الذى» -> «الذي»، «إسم» -> «اسم»).
 */
export function normalizeForSpeech(text: string): string {
  return text
    .replace(/(?<![\u0621-\u064A])الى(?![\u0621-\u064A])/g, 'إلى')
    .replace(/(?<![\u0621-\u064A])الذى(?![\u0621-\u064A])/g, 'الذي')
    .replace(/(?<![\u0621-\u064A])التى(?![\u0621-\u064A])/g, 'التي')
    .replace(/(?<![\u0621-\u064A])فى(?![\u0621-\u064A])/g, 'في')
    .replace(/(?<![\u0621-\u064A])إسم(?![\u0621-\u064A])/g, 'اسم')
    .replace(/إنشاء\s+الله/g, 'إن شاء الله')
    .replace(/ـ+/g, '');
}

function applyRules(text: string, rules: LexiconRules): string {
  let out = normalizeForSpeech(text);
  for (const [pattern, replacement] of rules) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

/**
 * تشكيل النص للنطق بشكل غير متزامن مع تحميل كسول وتخزين مؤقت.
 */
export async function diacritize(text: string): Promise<string> {
  if (!text || !text.trim()) return text;
  const rules = await getLexicon();
  return applyRules(text, rules);
}

/**
 * تشكيل فوري متزامن (Fallback).
 */
export function diacritizeSync(text: string): string {
  if (!text || !text.trim()) return text;
  return applyRules(text, cachedLexicon ?? CORE_FALLBACK_RULES);
}

/**
 * ضمان عدم تعديل النص المعروض بصرياً أبداً.
 */
export function protectDisplay(text: string): string {
  return text;
}
