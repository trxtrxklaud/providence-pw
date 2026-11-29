// Educational resources index — external links (kidipage.com) + optional local PDFs (public/resources)
// Each level maps to a primary school year. Local PDFs can be dropped into public/resources/
// and referenced with `/resources/<file>.pdf` in the `url` field with `local: true`.

export type ResourceType = 'worksheet' | 'coloring' | 'craft';

export interface ResourceItem {
  id: string;
  titleAr: string;
  titleFr: string;
  url: string;
  local?: boolean;
  type: ResourceType;
  subjectAr: string;
  subjectFr: string;
}

export interface ResourceLevel {
  id: number;
  labelAr: string;
  labelFr: string;
  gradeAr: string;
  gradeFr: string;
  items: ResourceItem[];
}

const KP = 'https://www.kidipage.com/';

const r = (
  id: string,
  titleAr: string,
  titleFr: string,
  path: string,
  type: ResourceType,
  subjectAr: string,
  subjectFr: string,
): ResourceItem => ({
  id,
  titleAr,
  titleFr,
  url: KP + path,
  type,
  subjectAr,
  subjectFr,
});

export const SUBJECTS = [
  { key: 'math', ar: 'الرياضيات', fr: 'Mathématiques', icon: '🔢', color: 'bg-blue-500' },
  { key: 'coloring', ar: 'التلوين', fr: 'Coloriage', icon: '🎨', color: 'bg-pink-500' },
  { key: 'language', ar: 'القراءة والكتابة', fr: 'Lecture & Écriture', icon: '📖', color: 'bg-purple-500' },
  { key: 'puzzles', ar: 'ألغاز وتحديات', fr: 'Labyrinthes & Jeux', icon: '🧩', color: 'bg-orange-500' },
  { key: 'seasons', ar: 'فصول السنة', fr: 'Saisons', icon: '🍂', color: 'bg-green-500' },
] as const;

export type SubjectKey = (typeof SUBJECTS)[number]['key'];

export const RESOURCE_LEVELS: ResourceLevel[] = [
  {
    id: 1,
    labelAr: 'السنة الأولى',
    labelFr: 'Première année',
    gradeAr: '7 سنوات',
    gradeFr: '7 ans',
    items: [
      r('l1-numbers', 'الأعداد إلى 10', 'Les nombres jusqu\'à 10', 'worksheets/numbers/index.html', 'worksheet', 'math', 'math'),
      r('l1-counting', 'العدّ إلى 10', 'Compter jusqu\'à 10', 'worksheets/math/counting/index.html', 'worksheet', 'math', 'math'),
      r('l1-simple-math', 'حساب بسيط (إلى 10)', 'Calcul simple (jusqu\'à 10)', 'worksheets/math/simple-math/index.html', 'worksheet', 'math', 'math'),
      r('l1-addition', 'الجمع (إلى 10)', 'Addition (jusqu\'à 10)', 'worksheets/math/addition/index.html', 'worksheet', 'math', 'math'),
      r('l1-color-num', 'لوّن حسب الأعداد', 'Colorier par nombres', 'worksheets/math/color-by-numbers/index.html', 'worksheet', 'math', 'math'),
      r('l1-mazes', 'متاهات بسيطة', 'Labyrinthes simples', 'worksheets/mazes-for-kids/index.html', 'worksheet', 'puzzles', 'puzzles'),
      r('l1-dots', 'توصيل النقاط (إلى 20)', 'Relier les points (jusqu\'à 20)', 'worksheets/dot-to-dot/index.html', 'worksheet', 'puzzles', 'puzzles'),
      r('l1-coloring-animals', 'تلوين: الحيوانات', 'Coloriage: Animaux', 'coloring-pages/animals/index.html', 'coloring', 'coloring', 'coloring'),
      r('l1-coloring-fruits', 'تلوين: الفواكه', 'Coloriage: Fruits', 'coloring-pages/fruits/index.html', 'coloring', 'coloring', 'coloring'),
      r('l1-coloring-veg', 'تلوين: الخضروات', 'Coloriage: Légumes', 'coloring-pages/vegetables/index.html', 'coloring', 'coloring', 'coloring'),
      r('l1-coloring-birds', 'تلوين: الطيور', 'Coloriage: Oiseaux', 'coloring-pages/animals/birds/index.html', 'coloring', 'coloring', 'coloring'),
      r('l1-coloring-spring', 'تلوين: الربيع', 'Coloriage: Printemps', 'coloring-pages/seasons/spring/index.html', 'coloring', 'seasons', 'seasons'),
      r('l1-preschool', 'أوراق تمهيدية', 'Fiches préscolaires', 'worksheets/preschool/index.html', 'worksheet', 'language', 'language'),
      r('l1-alphabet', 'الحروف الإنجليزية', 'Alphabet anglais', 'worksheets/english/alphabet-letters/index.html', 'worksheet', 'language', 'language'),
    ],
  },
  {
    id: 2,
    labelAr: 'السنة الثانية',
    labelFr: 'Deuxième année',
    gradeAr: '8 سنوات',
    gradeFr: '8 ans',
    items: [
      r('l2-addition-adv', 'جمع متقدم', 'Additions avancées', 'worksheets/math/addition-for-kids/index.html', 'worksheet', 'math', 'math'),
      r('l2-subtraction', 'الطرح (إلى 10)', 'Soustraction (jusqu\'à 10)', 'worksheets/math/subtraction/index.html', 'worksheet', 'math', 'math'),
      r('l2-subtraction-adv', 'طرح متقدم', 'Soustractions avancées', 'worksheets/math/subtraction-for-kids/index.html', 'worksheet', 'math', 'math'),
      r('l2-greater', 'أكبر وأصغر', 'Plus grand / plus petit', 'worksheets/math/greater-than-less-than/index.html', 'worksheet', 'math', 'math'),
      r('l2-numbers10', 'الأعداد أكبر من 10', 'Nombres > 10', 'worksheets/numbers-greater-then-10/index.html', 'worksheet', 'math', 'math'),
      r('l2-time', 'قراءة الساعة', 'Lire l\'heure', 'worksheets/telling-the-time/index.html', 'worksheet', 'math', 'math'),
      r('l2-dots-adv', 'توصيل النقاط المتقدم', 'Relier les points avancé', 'worksheets/connect-the-dots/index.html', 'worksheet', 'puzzles', 'puzzles'),
      r('l2-mazes-adv', 'متاهات متقدمة', 'Labyrinthes avancés', 'worksheets/printable-mazes/index.html', 'worksheet', 'puzzles', 'puzzles'),
      r('l2-coloring-unicorn', 'تلوين: وحيد القرن', 'Coloriage: Licorne', 'coloring-pages/animals/unicorn/index.html', 'coloring', 'coloring', 'coloring'),
      r('l2-coloring-dino', 'تلوين: الديناصورات', 'Coloriage: Dinosaures', 'coloring-pages/animals/dinosaur/index.html', 'coloring', 'coloring', 'coloring'),
      r('l2-coloring-butterflies', 'تلوين: الفراشات', 'Coloriage: Papillons', 'coloring-pages/animals/butterflies/index.html', 'coloring', 'coloring', 'coloring'),
      r('l2-coloring-summer', 'تلوين: الصيف', 'Coloriage: Été', 'coloring-pages/seasons/summer/index.html', 'coloring', 'seasons', 'seasons'),
      r('l2-kindergarten', 'أوراق الروضة (تعميق)', 'Fiches maternelle+', 'worksheets/kindergarten/index.html', 'worksheet', 'language', 'language'),
      r('l2-english-words', 'كلمات إنجليزية', 'Mots anglais', 'worksheets/english/english-words/index.html', 'worksheet', 'language', 'language'),
    ],
  },
  {
    id: 3,
    labelAr: 'السنة الثالثة',
    labelFr: 'Troisième année',
    gradeAr: '9 سنوات',
    gradeFr: '9 ans',
    items: [
      r('l3-fractions', 'الكسور', 'Fractions', 'worksheets/math/fractions/index.html', 'worksheet', 'math', 'math'),
      r('l3-skip', 'العدّ القفزي', 'Compter de n en n', 'worksheets/math/skip-counting/index.html', 'worksheet', 'math', 'math'),
      r('l3-math-adv', 'حساب متقدم', 'Calcul avancé', 'worksheets/math/math-for-kids/index.html', 'worksheet', 'math', 'math'),
      r('l3-first-grade', 'أوراق السنة الأولى (مراجعة)', 'Fiches CP (révision)', 'worksheets/first-grade/index.html', 'worksheet', 'language', 'language'),
      r('l3-mandalas', 'ماندالا بسيطة', 'Mandalas simples', 'coloring-pages/mandala/simple-mandalas/index.html', 'coloring', 'coloring', 'coloring'),
      r('l3-mandalas-animals', 'ماندالا حيوانات', 'Mandalas animaux', 'coloring-pages/mandala/mandalas-animals/index.html', 'coloring', 'coloring', 'coloring'),
      r('l3-coloring-autumn', 'تلوين: الخريف', 'Coloriage: Automne', 'coloring-pages/seasons/autumn/index.html', 'coloring', 'seasons', 'seasons'),
      r('l3-coloring-winter', 'تلوين: الشتاء', 'Coloriage: Hiver', 'coloring-pages/seasons/winter/index.html', 'coloring', 'seasons', 'seasons'),
      r('l3-crafts', 'أشغال يدوية', 'Bricolages enfants', 'craft/crafts-for-kids/index.html', 'craft', 'puzzles', 'puzzles'),
      r('l3-craft-adv', 'أشغال يدوية متقدمة', 'Bricolages avancés', 'craft/craft-projects/index.html', 'craft', 'puzzles', 'puzzles'),
    ],
  },
];
