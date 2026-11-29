// Tunisian primary curriculum worksheets — Trimester 1
// Original content generated in-app (printable A4), Arabic + French.

export type Subject = 'math' | 'ar' | 'fr';

export interface WorksheetDef {
  type: WorksheetType;
  level: 1 | 2 | 3;
  subject: Subject;
  titleAr: string;
  titleFr: string;
  skillAr: string;
  skillFr: string;
  insAr: string;
  insFr: string;
}

export type WorksheetType =
  | 'trace_numbers'
  | 'count_objects'
  | 'compare'
  | 'order'
  | 'add_simple'
  | 'trace_letters_ar'
  | 'numbers_99'
  | 'add_2digit'
  | 'sub_simple'
  | 'doubles'
  | 'trace_words_ar'
  | 'fr_syllables'
  | 'numbers_999'
  | 'add_carry'
  | 'sub_2digit'
  | 'mult_tables'
  | 'fr_conjugation'
  | 'ar_plural';

export const WORKSHEETS: WorksheetDef[] = [
  // ── السنة الأولى — الثلاثي الأول ──
  {
    type: 'trace_numbers', level: 1, subject: 'math',
    titleAr: 'تتبّع الأعداد من 0 إلى 9', titleFr: 'Traçage des chiffres 0 à 9',
    skillAr: 'كتابة الأعداد بشكل صحيح', skillFr: 'Écriture correcte des chiffres',
    insAr: 'تتبّع كل عدد ثم اكتبه بنفسك في المربعات الفارغة.',
    insFr: 'Repasse sur chaque chiffre puis écris-le dans les cases vides.',
  },
  {
    type: 'count_objects', level: 1, subject: 'math',
    titleAr: 'العدّ من 1 إلى 9', titleFr: 'Compter de 1 à 9',
    skillAr: 'عدّ الأشياء وكتابة العدد', skillFr: 'Dénombrement et écriture du nombre',
    insAr: 'عُدّ الأشياء واكتب العدد في المربع.',
    insFr: 'Compte les objets et écris le nombre dans la case.',
  },
  {
    type: 'compare', level: 1, subject: 'math',
    titleAr: 'المقارنة: أكبر، أصغر، يساوي', titleFr: 'Comparer: plus grand, plus petit, égal',
    skillAr: 'مقارنة الأعداد واستعمال الرموز', skillFr: 'Comparer les nombres avec les symboles',
    insAr: 'ضع الرمز المناسب (> أو < أو =) في الدائرة.',
    insFr: 'Écris le bon symbole (> , < ou =) dans le cercle.',
  },
  {
    type: 'order', level: 1, subject: 'math',
    titleAr: 'ترتيب الأعداد', titleFr: 'Ranger les nombres',
    skillAr: 'الترتيب التصاعدي والتنازلي', skillFr: 'Ordre croissant et décroissant',
    insAr: 'رتّب الأعداد بالترتيب المطلوب في المربعات.',
    insFr: 'Range les nombres dans l\'ordre demandé dans les cases.',
  },
  {
    type: 'add_simple', level: 1, subject: 'math',
    titleAr: 'الجمع البسيط', titleFr: 'Additions simples',
    skillAr: 'حساب جمع بنتائج لا تتجاوز 10', skillFr: 'Calculer des sommes jusqu\'à 10',
    insAr: 'احسب ثم اكتب النتيجة.',
    insFr: 'Calcule puis écris le résultat.',
  },
  {
    type: 'trace_letters_ar', level: 1, subject: 'ar',
    titleAr: 'تتبّع الحروف الهجائية', titleFr: 'Traçage des lettres arabes',
    skillAr: 'كتابة الحروف بشكل صحيح', skillFr: 'Écriture correcte des lettres',
    insAr: 'تتبّع كل حرف ثم اكتبه بنفسك.',
    insFr: 'Repasse sur chaque lettre puis écris-la.',
  },

  // ── السنة الثانية — الثلاثي الأول ──
  {
    type: 'numbers_99', level: 2, subject: 'math',
    titleAr: 'الأعداد حتى 99: التفكيك', titleFr: 'Les nombres jusqu\'à 99: décomposition',
    skillAr: 'تفكيك العدد إلى عشرات وآحاد', skillFr: 'Décomposer en dizaines et unités',
    insAr: 'فكّك كل عدد إلى عشرات وآحاد.',
    insFr: 'Décompose chaque nombre en dizaines et unités.',
  },
  {
    type: 'add_2digit', level: 2, subject: 'math',
    titleAr: 'الجمع بدون احتفال', titleFr: 'Additions sans retenue',
    skillAr: 'جمع عددين من رقمين', skillFr: 'Additionner deux nombres à 2 chiffres',
    insAr: 'احسب بالعمود ثم اكتب النتيجة.',
    insFr: 'Calcule en colonne puis écris le résultat.',
  },
  {
    type: 'sub_simple', level: 2, subject: 'math',
    titleAr: 'الطرح', titleFr: 'Soustractions',
    skillAr: 'حساب الفرق', skillFr: 'Calculer une différence',
    insAr: 'احسب ثم اكتب النتيجة.',
    insFr: 'Calcule puis écris le résultat.',
  },
  {
    type: 'doubles', level: 2, subject: 'math',
    titleAr: 'المضاعفة والنصفية', titleFr: 'Doubles et moitiés',
    skillAr: 'حساب المضاعف ونصف العدد', skillFr: 'Calculer le double et la moitié',
    insAr: 'اكتب مضاعف العدد أو نصفه حسب المطلوب.',
    insFr: 'Écris le double ou la moitié du nombre demandé.',
  },
  {
    type: 'trace_words_ar', level: 2, subject: 'ar',
    titleAr: 'تتبّع كلمات', titleFr: 'Traçage de mots arabes',
    skillAr: 'كتابة كلمات بسيطة', skillFr: 'Écriture de mots simples',
    insAr: 'تتبّع كل كلمة ثم اكتبها بنفسك.',
    insFr: 'Repasse sur chaque mot puis écris-le.',
  },
  {
    type: 'fr_syllables', level: 2, subject: 'fr',
    titleAr: 'قراءة المقاطع', titleFr: 'Lecture de syllabes',
    skillAr: 'قراءة المقاطع والكلمات', skillFr: 'Lire des syllabes et des mots',
    insAr: 'اقرأ كل مقطع ثم الكلمات المكونة منه (3 مرات).',
    insFr: 'Lis chaque syllabe puis les mots (3 fois).',
  },

  // ── السنة الثالثة — الثلاثي الأول ──
  {
    type: 'numbers_999', level: 3, subject: 'math',
    titleAr: 'الأعداد حتى 999', titleFr: 'Les nombres jusqu\'à 999',
    skillAr: 'تحديد مئات وعشرات وآحاد العدد', skillFr: 'Identifier centaines, dizaines, unités',
    insAr: 'اكتب عدد المئات والعشرات والآحاد لكل عدد.',
    insFr: 'Écris le nombre de centaines, dizaines et unités.',
  },
  {
    type: 'add_carry', level: 3, subject: 'math',
    titleAr: 'الجمع مع الاحتفال', titleFr: 'Additions avec retenue',
    skillAr: 'جمع عددين مع الاحتفال', skillFr: 'Additionner avec retenue',
    insAr: 'احسب بالعمود مع وضع الاحتفال.',
    insFr: 'Calcule en colonne avec la retenue.',
  },
  {
    type: 'sub_2digit', level: 3, subject: 'math',
    titleAr: 'الطرح', titleFr: 'Soustractions',
    skillAr: 'طرح عددين', skillFr: 'Soustraire deux nombres',
    insAr: 'احسب بالعمود ثم اكتب النتيجة.',
    insFr: 'Calcule en colonne puis écris le résultat.',
  },
  {
    type: 'mult_tables', level: 3, subject: 'math',
    titleAr: 'جداول الضرب: 2 و 5 و 10', titleFr: 'Tables de multiplication: 2, 5 et 10',
    skillAr: 'حفظ واستعمال جداول الضرب', skillFr: 'Mémoriser et utiliser les tables',
    insAr: 'احسب جداء كل عملية.',
    insFr: 'Calcule chaque produit.',
  },
  {
    type: 'fr_conjugation', level: 3, subject: 'fr',
    titleAr: 'تصريف الأفعال être و avoir', titleFr: 'Conjugaison: être et avoir',
    skillAr: 'تصريف الأفعال في الحاضر', skillFr: 'Conjuguer au présent',
    insAr: 'اكتب الشكل المناسب للفعل (être أو avoir).',
    insFr: 'Écris la forme correcte du verbe (être ou avoir).',
  },
  {
    type: 'ar_plural', level: 3, subject: 'ar',
    titleAr: 'المفرد والجمع', titleFr: 'Singulier et pluriel',
    skillAr: 'ربط المفرد بجمعه', skillFr: 'Relier le singulier à son pluriel',
    insAr: 'اكتب رقم الجمع المقابل لكل مفرد.',
    insFr: 'Écris le numéro du pluriel correspondant.',
  },
];

export function getWorksheetsForLevel(level: number): WorksheetDef[] {
  return WORKSHEETS.filter((w) => w.level === level);
}

export function getWorksheet(level: number, type: string): WorksheetDef | undefined {
  return WORKSHEETS.find((w) => w.level === level && w.type === type);
}

// ────────────────────────── Generators ──────────────────────────

const rnd = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(arr: readonly T[]): T => arr[rnd(arr.length)];
const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export interface CountItem { emoji: string; n: number }
export interface CompareItem { a: number; b: number }
export interface OrderItem { nums: number[]; dir: 'asc' | 'desc' }
export interface CalcItem { a: number; op: '+' | '-' | '×'; b: number }
export interface DoubleItem { a: number; mode: 'double' | 'half' }
export interface DecompItem { n: number }
export interface SyllableItem { syl: string; words: string[] }
export interface ConjItem { text: string; verb: 'être' | 'avoir'; ans: string }
export interface PluralItem { sing: string; plur: string }

export type WorksheetItems =
  | { kind: 'trace'; chars: string[]; per: number }
  | { kind: 'count'; items: CountItem[] }
  | { kind: 'compare'; items: CompareItem[] }
  | { kind: 'order'; items: OrderItem[] }
  | { kind: 'calc'; items: CalcItem[] }
  | { kind: 'doubles'; items: DoubleItem[] }
  | { kind: 'decomp'; items: DecompItem[]; parts: ('c' | 'd' | 'u')[] }
  | { kind: 'syllables'; items: SyllableItem[] }
  | { kind: 'conjugation'; items: ConjItem[] }
  | { kind: 'plural'; items: PluralItem[] };

const COUNT_EMOJIS = ['🍎', '✏️', '⭐', '🐟', '🎈', '🌸', '🐦', '🚗', '🍓'] as const;
const AR_LETTERS = ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ'] as const;
const AR_WORDS = ['اسمي', 'مدرستي', 'تونس', 'قلمي', 'كتابي', 'باب', 'حديقة'] as const;

const CONJ_SENTENCES: ConjItem[] = [
  { text: "Je ………… étudiant(e).", verb: 'être', ans: 'suis' },
  { text: "Tu ………… mon ami(e).", verb: 'être', ans: 'es' },
  { text: "Il ………… à l'école.", verb: 'être', ans: 'est' },
  { text: "Elle ………… contente.", verb: 'être', ans: 'est' },
  { text: "Nous ………… en classe.", verb: 'être', ans: 'sommes' },
  { text: "Vous ………… les bienvenus.", verb: 'être', ans: 'êtes' },
  { text: "Ils ………… tunisiens.", verb: 'être', ans: 'sont' },
  { text: "J'………… un crayon.", verb: 'avoir', ans: 'ai' },
  { text: "Tu ………… une gomme.", verb: 'avoir', ans: 'as' },
  { text: "Nous ………… deux cahiers.", verb: 'avoir', ans: 'avons' },
];

const PLURAL_PAIRS: PluralItem[] = [
  { sing: 'قلم', plur: 'أقلام' },
  { sing: 'كتاب', plur: 'كتب' },
  { sing: 'باب', plur: 'أبواب' },
  { sing: 'ولد', plur: 'أولاد' },
  { sing: 'حقيبة', plur: 'حقائب' },
  { sing: 'درس', plur: 'دروس' },
  { sing: 'مدرسة', plur: 'مدارس' },
  { sing: 'ورقة', plur: 'أوراق' },
];

const SYLLABLE_SETS: SyllableItem[] = [
  { syl: 'ba', words: ['balle', 'bateau'] },
  { syl: 'ma', words: ['maman', 'mal'] },
  { syl: 'la', words: ['lapin', 'lait'] },
  { syl: 'ta', words: ['table', 'tapis'] },
  { syl: 'de', words: ['dessin', 'deux'] },
  { syl: 'fi', words: ['fille', 'fleur'] },
  { syl: 'ro', words: ['robe', 'robot'] },
  { syl: 'vu', words: ['voiture', 'venu'] },
];

export function generateWorksheet(type: WorksheetType): WorksheetItems {
  switch (type) {
    case 'trace_numbers':
      return { kind: 'trace', chars: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], per: 5 };
    case 'trace_letters_ar':
      return { kind: 'trace', chars: [...AR_LETTERS], per: 5 };
    case 'trace_words_ar':
      return { kind: 'trace', chars: shuffle([...AR_WORDS]).slice(0, 4), per: 3 };

    case 'count_objects': {
      const emojis = shuffle([...COUNT_EMOJIS]).slice(0, 8);
      return {
        kind: 'count',
        items: emojis.map((emoji) => ({ emoji, n: rnd(9) + 1 })),
      };
    }

    case 'compare':
      return {
        kind: 'compare',
        items: Array.from({ length: 10 }, () => {
          const a = rnd(10);
          let b = rnd(10);
          if (b === a) b = (b + 1) % 10;
          return { a, b };
        }),
      };

    case 'order':
      return {
        kind: 'order',
        items: Array.from({ length: 4 }, (_, i) => {
          const base = rnd(6);
          const nums = shuffle([base, base + 1, base + 2, base + 3, base + 4]);
          return { nums, dir: i % 2 === 0 ? 'asc' : 'desc' };
        }),
      };

    case 'add_simple':
      return {
        kind: 'calc',
        items: Array.from({ length: 15 }, () => {
          const a = rnd(8) + 1;
          const b = rnd(10 - a) + 1;
          return { a, op: '+' as const, b };
        }),
      };

    case 'add_2digit':
      return {
        kind: 'calc',
        items: Array.from({ length: 12 }, () => {
          const a = rnd(80) + 11;
          const u = 9 - (a % 10);
          const b = rnd(8) + 1 + Math.floor(rnd(u) / 1) * 10;
          return { a, op: '+' as const, b };
        }),
      };

    case 'add_carry':
      return {
        kind: 'calc',
        items: Array.from({ length: 12 }, () => {
          const a = rnd(70) + 15;
          const bU = 10 - (a % 10) + rnd(5);
          const b = Math.floor(rnd(6) + 1) * 10 + bU;
          return { a, op: '+' as const, b };
        }),
      };

    case 'sub_simple':
      return {
        kind: 'calc',
        items: Array.from({ length: 12 }, () => {
          const a = rnd(16) + 5;
          const b = rnd(a - 1) + 1;
          return { a, op: '-' as const, b };
        }),
      };

    case 'sub_2digit':
      return {
        kind: 'calc',
        items: Array.from({ length: 12 }, () => {
          const a = rnd(80) + 21;
          const b = rnd(a - 10) + 5;
          return { a, op: '-' as const, b };
        }),
      };

    case 'mult_tables':
      return {
        kind: 'calc',
        items: Array.from({ length: 15 }, () => {
          const a = pick([2, 5, 10] as const);
          const b = rnd(10) + 1;
          return { a, op: '×' as const, b };
        }),
      };

    case 'doubles':
      return {
        kind: 'doubles',
        items: Array.from({ length: 12 }, (_, i) => ({
          a: (rnd(12) + 2) * 2,
          mode: i % 2 === 0 ? ('double' as const) : ('half' as const),
        })),
      };

    case 'numbers_99':
      return { kind: 'decomp', items: Array.from({ length: 8 }, () => ({ n: rnd(90) + 10 })), parts: ['d', 'u'] };

    case 'numbers_999':
      return {
        kind: 'decomp',
        items: Array.from({ length: 8 }, () => {
          let n = rnd(900) + 100;
          if (n % 10 === 0) n += rnd(9) + 1;
          return { n };
        }),
        parts: ['c', 'd', 'u'],
      };

    case 'fr_syllables':
      return { kind: 'syllables', items: shuffle(SYLLABLE_SETS).slice(0, 6) };

    case 'fr_conjugation':
      return { kind: 'conjugation', items: shuffle(CONJ_SENTENCES) };

    case 'ar_plural': {
      const chosen = shuffle(PLURAL_PAIRS).slice(0, 6);
      return { kind: 'plural', items: chosen.map((it) => ({ sing: it.sing, plur: it.plur })) };
    }

    default:
      return { kind: 'calc', items: [] };
  }
}
