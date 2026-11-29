// بنك التمارين — المنهاج التونسي الرسمي (التعليم الابتدائي)
// Exercise bank — Tunisian primary curriculum (Years 1-6)
// Original content aligned with the official program, classified like national platforms:
// Year (1-6) × Subject (8) × Trimester (1-3) × Exercise type.

export type SubjectKey =
  | 'ar' | 'math' | 'science' | 'islamic' | 'fr' | 'en' | 'histgeo' | 'civic';

export type ExType = 'mcq' | 'short' | 'tf' | 'problem';

export interface Exercise {
  id: string;
  year: 1 | 2 | 3 | 4 | 5 | 6;
  subject: SubjectKey;
  trimester: 1 | 2 | 3;
  type: ExType;
  q: string;
  options?: string[];
  answer: string;
  hint?: string;
}

export const SUBJECTS: Record<SubjectKey, { ar: string; fr: string; icon: string; color: string }> = {
  ar: { ar: 'اللغة العربية', fr: 'Arabe', icon: '📖', color: 'bg-emerald-500' },
  math: { ar: 'الرياضيات', fr: 'Mathématiques', icon: '🔢', color: 'bg-blue-500' },
  science: { ar: 'الإيقاظ العلمي', fr: 'Sciences', icon: '🔬', color: 'bg-teal-500' },
  islamic: { ar: 'التربية الإسلامية', fr: 'Éducation islamique', icon: '🕌', color: 'bg-green-600' },
  fr: { ar: 'الفرنسية', fr: 'Français', icon: '🇫🇷', color: 'bg-indigo-500' },
  en: { ar: 'الإنجليزية', fr: 'Anglais', icon: '🇬🇧', color: 'bg-rose-500' },
  histgeo: { ar: 'التاريخ والجغرافيا', fr: 'Histoire-Géo', icon: '🗺️', color: 'bg-amber-600' },
  civic: { ar: 'التربية المدنية', fr: 'Éducation civique', icon: '🤝', color: 'bg-purple-500' },
};

export const TYPE_LABELS: Record<ExType, { ar: string; icon: string }> = {
  mcq: { ar: 'اختيار من متعدد', icon: '🔤' },
  short: { ar: 'إجابة قصيرة', icon: '✏️' },
  tf: { ar: 'صح / خطأ', icon: '⚖️' },
  problem: { ar: 'مسألة', icon: '🧮' },
};

export const TRIMESTER_LABELS: Record<1 | 2 | 3, string> = {
  1: 'الثلاثي الأول',
  2: 'الثلاثي الثاني',
  3: 'الثلاثي الثالث',
};

const E: Exercise[] = [
  // ══════════ السنة الأولى ══════════
  { id: 'y1-ar-t1-1', year: 1, subject: 'ar', trimester: 1, type: 'mcq', q: 'ما هو أول حرف في كلمة "أَسَد"؟', options: ['أ', 'س', 'د'], answer: 'أ' },
  { id: 'y1-ar-t1-2', year: 1, subject: 'ar', trimester: 1, type: 'tf', q: 'حرف "ب" نقطة تحته واحدة.', answer: 'صح' },
  { id: 'y1-ar-t1-3', year: 1, subject: 'ar', trimester: 1, type: 'short', q: 'أكمل: أَ ـ بَ ـ تَ ـ …', answer: 'ثَ', hint: 'ت solar letter مع النقاط الثلاث فوق' },
  { id: 'y1-math-t1-1', year: 1, subject: 'math', trimester: 1, type: 'short', q: 'أحسب: 3 + 4 = …', answer: '7' },
  { id: 'y1-math-t1-2', year: 1, subject: 'math', trimester: 1, type: 'mcq', q: 'ما هو العدد الذي يأتي بعد 6؟', options: ['5', '7', '8'], answer: '7' },
  { id: 'y1-math-t1-3', year: 1, subject: 'math', trimester: 1, type: 'short', q: 'عندي 5 تفاحات وأكلت 2. كم بقي؟', answer: '3' },
  { id: 'y1-math-t1-4', year: 1, subject: 'math', trimester: 1, type: 'mcq', q: 'أي عدد أكبر: 4 أم 8؟', options: ['4', '8'], answer: '8' },
  { id: 'y1-islamic-t1-1', year: 1, subject: 'islamic', trimester: 1, type: 'mcq', q: 'كم عدد أركان الإسلام؟', options: ['3', '5', '7'], answer: '5' },
  { id: 'y1-islamic-t1-2', year: 1, subject: 'islamic', trimester: 1, type: 'short', q: 'ما هي الصلاة التي نصليها في الصباح الباكر؟', answer: 'الفجر' },
  { id: 'y1-fr-t1-1', year: 1, subject: 'fr', trimester: 1, type: 'mcq', q: 'Complète: "b ___ lle" (balle)', options: ['a', 'o', 'u'], answer: 'a' },
  { id: 'y1-fr-t1-2', year: 1, subject: 'fr', trimester: 1, type: 'short', q: 'Écris la première lettre de l\'alphabet.', answer: 'a' },
  { id: 'y1-civic-t1-1', year: 1, subject: 'civic', trimester: 1, type: 'mcq', q: 'كيف نُحيّي المعلم عند الدخول للقسم؟', options: ['بالسلام', 'بالصمت', 'بالصراخ'], answer: 'بالسلام' },

  // ══════════ السنة الثانية ══════════
  { id: 'y2-math-t1-1', year: 2, subject: 'math', trimester: 1, type: 'short', q: 'أحسب: 25 + 14 = …', answer: '39' },
  { id: 'y2-math-t1-2', year: 2, subject: 'math', trimester: 1, type: 'short', q: 'في العدد 47: كم عدد العشرات؟', answer: '4' },
  { id: 'y2-math-t1-3', year: 2, subject: 'math', trimester: 1, type: 'problem', q: 'اشترى سامي 12 قلماً، ثم اشترى 6 أخرى. كم قلماً معه الآن؟', answer: '18' },
  { id: 'y2-math-t1-4', year: 2, subject: 'math', trimester: 1, type: 'short', q: 'ضعف العدد 6 هو …', answer: '12' },
  { id: 'y2-ar-t1-1', year: 2, subject: 'ar', trimester: 1, type: 'mcq', q: 'جمع كلمة "قلم" هو:', options: ['قلمون', 'أقلام', 'قلام'], answer: 'أقلام' },
  { id: 'y2-ar-t1-2', year: 2, subject: 'ar', trimester: 1, type: 'tf', q: 'كلمة "مدرسة" اسم.', answer: 'صح' },
  { id: 'y2-fr-t1-1', year: 2, subject: 'fr', trimester: 1, type: 'mcq', q: 'Quel mot commence par "ch" ?', options: ['chat', 'lune', 'table'], answer: 'chat' },
  { id: 'y2-fr-t1-2', year: 2, subject: 'fr', trimester: 1, type: 'short', q: 'Écris en chiffres: "vingt" = …', answer: '20' },
  { id: 'y2-islamic-t1-1', year: 2, subject: 'islamic', trimester: 1, type: 'short', q: 'قبل الأكل نقول: …', answer: 'بسم الله' },
  { id: 'y2-science-t1-1', year: 2, subject: 'science', trimester: 1, type: 'mcq', q: 'كم عدد أرجل الإنسان؟', options: ['2', '4', '6'], answer: '2' },

  // ══════════ السنة الثالثة ══════════
  { id: 'y3-math-t1-1', year: 3, subject: 'math', trimester: 1, type: 'short', q: 'أحسب: 145 + 238 = …', answer: '383' },
  { id: 'y3-math-t1-2', year: 3, subject: 'math', trimester: 1, type: 'short', q: '5 × 4 = …', answer: '20' },
  { id: 'y3-math-t1-3', year: 3, subject: 'math', trimester: 1, type: 'problem', q: 'في قسم 24 تلميذاً، 10 منهم بنات. كم عدد الأولاد؟', answer: '14' },
  { id: 'y3-math-t1-4', year: 3, subject: 'math', trimester: 1, type: 'short', q: 'في العدد 352: ما هو رقم المئات؟', answer: '3' },
  { id: 'y3-ar-t1-1', year: 3, subject: 'ar', trimester: 1, type: 'mcq', q: 'المفرد من "أقلام" هو:', options: ['قلمان', 'قلم', 'قلامة'], answer: 'قلم' },
  { id: 'y3-ar-t1-2', year: 3, subject: 'ar', trimester: 1, type: 'short', q: 'عكس كلمة "كبير" هو …', answer: 'صغير' },
  { id: 'y3-fr-t1-1', year: 3, subject: 'fr', trimester: 1, type: 'short', q: 'Conjugue "être": Je ___ étudiant.', answer: 'suis' },
  { id: 'y3-fr-t1-2', year: 3, subject: 'fr', trimester: 1, type: 'tf', q: '"Nous avons" = "Nous sommes".', answer: 'خطأ' },
  { id: 'y3-science-t1-1', year: 3, subject: 'science', trimester: 1, type: 'mcq', q: 'ماذا يحتاج النبات لينمو؟', options: ['الماء والضوء', 'الحجر', 'البلاستيك'], answer: 'الماء والضوء' },
  { id: 'y3-science-t1-2', year: 3, subject: 'science', trimester: 1, type: 'tf', q: 'الأسد نبات آكل.', answer: 'خطأ' },
  { id: 'y3-islamic-t1-1', year: 3, subject: 'islamic', trimester: 1, type: 'short', q: 'كم عدد ركعات صلاة المغرب؟', answer: '3' },
  { id: 'y3-civic-t1-1', year: 3, subject: 'civic', trimester: 1, type: 'mcq', q: 'ماذا نفعل عند إشارة المرور الحمراء؟', options: ['نتوقف', 'نركض', 'نصفّق'], answer: 'نتوقف' },

  // ══════════ السنة الرابعة ══════════
  { id: 'y4-math-t1-1', year: 4, subject: 'math', trimester: 1, type: 'short', q: 'أحسب: 1250 + 2375 = …', answer: '3625' },
  { id: 'y4-math-t1-2', year: 4, subject: 'math', trimester: 1, type: 'problem', q: 'سعر الدفتر 3 دنانير. كم ثمن 4 دفاتر؟', answer: '12' },
  { id: 'y4-math-t1-3', year: 4, subject: 'math', trimester: 1, type: 'short', q: '7 × 8 = …', answer: '56' },
  { id: 'y4-math-t1-4', year: 4, subject: 'math', trimester: 1, type: 'mcq', q: 'المضاعف الأول للعدد 9 أقل من 50 ويتجاوز 40 هو:', options: ['36', '45', '54'], answer: '45' },
  { id: 'y4-ar-t1-1', year: 4, subject: 'ar', trimester: 1, type: 'short', q: 'أعطِ مضاداً لكلمة "شجاع": …', answer: 'جبان' },
  { id: 'y4-ar-t1-2', year: 4, subject: 'ar', trimester: 1, type: 'tf', q: '"الطالب يقرأ الدرس" جملة فعلية.', answer: 'خطأ' },
  { id: 'y4-fr-t1-1', year: 4, subject: 'fr', trimester: 1, type: 'short', q: 'Conjugue "avoir": Vous ___ trois livres.', answer: 'avez' },
  { id: 'y4-science-t1-1', year: 4, subject: 'science', trimester: 1, type: 'mcq', q: 'دورة الماء: يتحول بخار الماء عند البرد إلى:', options: ['سحاب', 'رمل', 'نار'], answer: 'سحاب' },
  { id: 'y4-histgeo-t1-1', year: 4, subject: 'histgeo', trimester: 1, type: 'mcq', q: 'عاصمة تونس هي:', options: ['صفاقس', 'تونس', 'سوسة'], answer: 'تونس' },
  { id: 'y4-histgeo-t1-2', year: 4, subject: 'histgeo', trimester: 1, type: 'short', q: 'أكبر مدينة توجد على البحر في الجنوب التونسي (من أشهر جزرنا): جزيرة …', answer: 'جربة' },

  // ══════════ السنة الخامسة ══════════
  { id: 'y5-math-t1-1', year: 5, subject: 'math', trimester: 1, type: 'short', q: 'أحسب: 3456 ÷ 8 = …', answer: '432' },
  { id: 'y5-math-t1-2', year: 5, subject: 'math', trimester: 1, type: 'problem', q: 'مشتريّ 3 أقلام بـ 4 دنانير و200 مليم للقلم الواحد. ما ثمن 2 أقلام؟', answer: '8.4' },
  { id: 'y5-math-t1-3', year: 5, subject: 'math', trimester: 1, type: 'short', q: 'محيط مربع ضلعه 7 سم يساوي … سم', answer: '28' },
  { id: 'y5-ar-t1-1', year: 5, subject: 'ar', trimester: 1, type: 'short', q: 'استخرج الفعل: "التلميذ يكتب الواجب بجدّية". الفعل هو …', answer: 'يكتب' },
  { id: 'y5-fr-t1-1', year: 5, subject: 'fr', trimester: 1, type: 'short', q: 'Donne le pluriel de "cheval": …', answer: 'chevaux' },
  { id: 'y5-science-t1-1', year: 5, subject: 'science', trimester: 1, type: 'mcq', q: 'الجهاز الذي ينقل الدم في الجسم هو:', options: ['الدوران', 'الهضم', 'التنفس'], answer: 'الدوران' },
  { id: 'y5-histgeo-t1-1', year: 5, subject: 'histgeo', trimester: 1, type: 'mcq', q: 'من أعلن استقلال تونس سنة 1956؟', options: ['الحبيب بورقيبة', 'يوسف قرة', 'علي باشا'], answer: 'الحبيب بورقيبة' },
  { id: 'y5-en-t1-1', year: 5, subject: 'en', trimester: 1, type: 'mcq', q: 'What is the English word for "كتاب" ?', options: ['Book', 'Pen', 'Table'], answer: 'Book' },
  { id: 'y5-civic-t1-1', year: 5, subject: 'civic', trimester: 1, type: 'tf', q: 'احترام قانون المرور واجب مدني.', answer: 'صح' },

  // ══════════ السنة السادسة ══════════
  { id: 'y6-math-t1-1', year: 6, subject: 'math', trimester: 1, type: 'short', q: 'أحسب: 25% من 400 = …', answer: '100' },
  { id: 'y6-math-t1-2', year: 6, subject: 'math', trimester: 1, type: 'problem', q: 'سيارة تقطع 180 كلم في ساعتين. ما سرعتها بالكلم في الساعة؟', answer: '90' },
  { id: 'y6-math-t1-3', year: 6, subject: 'math', trimester: 1, type: 'short', q: 'مساحة مستطيل طوله 12 سم وعرضه 5 سم = … سم²', answer: '60' },
  { id: 'y6-math-t1-4', year: 6, subject: 'math', trimester: 1, type: 'mcq', q: 'ناتج 2³ (2 مرفوعاً للأس 3) هو:', options: ['6', '8', '9'], answer: '8' },
  { id: 'y6-ar-t1-1', year: 6, subject: 'ar', trimester: 1, type: 'short', q: 'أعرب: "كتبَ التلميذُ الدرسَ" — "التلميذُ" فاعل أم مفعول به؟', answer: 'فاعل' },
  { id: 'y6-fr-t1-1', year: 6, subject: 'fr', trimester: 1, type: 'short', q: 'Conjugue au futur: "Demain, je (aller) ___ à l\'école."', answer: 'irai' },
  { id: 'y6-science-t1-1', year: 6, subject: 'science', trimester: 1, type: 'mcq', q: 'أي كوكب يُعرف بالكوكب الأحمر؟', options: ['المريخ', 'الزهرة', 'المشتري'], answer: 'المريخ' },
  { id: 'y6-histgeo-t1-1', year: 6, subject: 'histgeo', trimester: 1, type: 'short', q: 'في أي سنة أُعلن الجمهورية التونسية؟', answer: '1957' },
  { id: 'y6-en-t1-1', year: 6, subject: 'en', trimester: 1, type: 'short', q: 'Translate: "J\'ai un chien" → "I have a ___"', answer: 'dog' },
  { id: 'y6-islamic-t1-1', year: 6, subject: 'islamic', trimester: 1, type: 'mcq', q: 'عدد أشهر الحرم في السنة الهجرية:', options: ['2', '3', '4'], answer: '4' },
  { id: 'y6-civic-t1-1', year: 6, subject: 'civic', trimester: 1, type: 'short', q: 'أول مبدأ من مبادئ حقوق الإنسان: الحرية، العدل، …', answer: 'المساواة' },
];

// Trimester 2 & 3 — starter sets per key level (extensible)
const MORE: Exercise[] = [
  { id: 'y2-math-t2-1', year: 2, subject: 'math', trimester: 2, type: 'short', q: 'أحسب: 34 − 12 = …', answer: '22' },
  { id: 'y3-math-t2-1', year: 3, subject: 'math', trimester: 2, type: 'short', q: 'أحسب: 500 − 275 = …', answer: '225' },
  { id: 'y4-math-t2-1', year: 4, subject: 'math', trimester: 2, type: 'short', q: 'أحسب: 12 × 11 = …', answer: '132' },
  { id: 'y5-math-t2-1', year: 5, subject: 'math', trimester: 2, type: 'short', q: 'حوّل: 3 كم = … م', answer: '3000' },
  { id: 'y6-math-t2-1', year: 6, subject: 'math', trimester: 2, type: 'short', q: 'أحسب: √81 = …', answer: '9' },
  { id: 'y6-math-t3-1', year: 6, subject: 'math', trimester: 3, type: 'short', q: 'أحسب: 15% من 2000 = …', answer: '300' },
  { id: 'y3-science-t2-1', year: 3, subject: 'science', trimester: 2, type: 'tf', q: 'الصوت ينتقل في الفراغ.', answer: 'خطأ' },
  { id: 'y5-fr-t2-1', year: 5, subject: 'fr', trimester: 2, type: 'mcq', q: 'Le contraire de "grand" est:', options: ['petit', 'gros', 'long'], answer: 'petit' },
  { id: 'y6-ar-t3-1', year: 6, subject: 'ar', trimester: 3, type: 'short', q: 'أكمل البيت الشعبي: "بلادي وإن جارت عليَّ …"', answer: 'عزيزة' },
];

export const EXERCISES: Exercise[] = [...E, ...MORE];

export function filterExercises(opts: {
  year?: number;
  subject?: SubjectKey | 'all';
  trimester?: number | 'all';
  type?: ExType | 'all';
}): Exercise[] {
  return EXERCISES.filter(
    (e) =>
      (opts.year === undefined || e.year === opts.year) &&
      (!opts.subject || opts.subject === 'all' || e.subject === opts.subject) &&
      (!opts.trimester || opts.trimester === 'all' || e.trimester === opts.trimester) &&
      (!opts.type || opts.type === 'all' || e.type === opts.type),
  );
}

export function countBySubject(year: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of EXERCISES) {
    if (e.year === year) out[e.subject] = (out[e.subject] || 0) + 1;
  }
  return out;
}
