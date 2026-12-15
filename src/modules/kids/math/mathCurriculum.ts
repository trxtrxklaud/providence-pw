export type TunisianYear = 1 | 2 | 3 | 4 | 5 | 6;

export type MathDifficulty = 1 | 2 | 3;

export type MathQuestionType =
  | 'direct'
  | 'missing'
  | 'compare'
  | 'double_half'
  | 'complement'
  | 'mul_10_100'
  | 'compound';

export type MathAnswerMode = 'number' | 'decimal' | 'compare';

export interface MathQuestion {
  id: string;
  year: TunisianYear;
  difficulty: MathDifficulty;
  type: MathQuestionType;
  answerMode: MathAnswerMode;
  prompt: string;
  expectedAnswer: string;
  numericAnswer: number | null;
  explanation: string;
}

export interface YearCurriculumSpec {
  year: TunisianYear;
  label: string;
  summary: string;
  maxNumber: number;
  allowMultiplication: boolean;
  allowDivision: boolean;
  allowDecimals: boolean;
  allowedTypes: ReadonlyArray<MathQuestionType>;
  difficultyLabels: Record<MathDifficulty, string>;
}

export const TUNISIAN_MATH_CURRICULUM: Record<TunisianYear, YearCurriculumSpec> = {
  1: {
    year: 1,
    label: 'السنة الأولى',
    summary: 'الأعداد 0–99، الجمع والطرح بلا احتفاظ، المقارنة، والمتمم إلى 10',
    maxNumber: 99,
    allowMultiplication: false,
    allowDivision: false,
    allowDecimals: false,
    allowedTypes: ['direct', 'missing', 'compare', 'complement'],
    difficultyLabels: {
      1: 'درجة 1 — ضمن 20',
      2: 'درجة 2 — ضمن 99 بلا احتفاظ',
      3: 'درجة 3 — تحدّي السنة الأولى',
    },
  },
  2: {
    year: 2,
    label: 'السنة الثانية',
    summary: 'الأعداد 0–999، الجمع والطرح، جداول 2 و3 و4 و5، والضعف والنصف',
    maxNumber: 999,
    allowMultiplication: true,
    allowDivision: false,
    allowDecimals: false,
    allowedTypes: ['direct', 'missing', 'compare', 'double_half', 'complement'],
    difficultyLabels: {
      1: 'درجة 1 — ضمن 100 وجداول 2 و5',
      2: 'درجة 2 — ضمن 999 وجداول 2–5',
      3: 'درجة 3 — الضعف والنصف والعدد الناقص',
    },
  },
  3: {
    year: 3,
    label: 'السنة الثالثة',
    summary: 'الأعداد 0–9999، الجداول كاملة، القسمة البسيطة، والضرب في 10 و100',
    maxNumber: 9999,
    allowMultiplication: true,
    allowDivision: true,
    allowDecimals: false,
    allowedTypes: ['direct', 'missing', 'compare', 'double_half', 'complement', 'mul_10_100'],
    difficultyLabels: {
      1: 'درجة 1 — الجداول والضرب في 10',
      2: 'درجة 2 — القسمة البسيطة وضمن 9999',
      3: 'درجة 3 — عمليات سريعة ومتنوعة',
    },
  },
  4: {
    year: 4,
    label: 'السنة الرابعة',
    summary: 'الأعداد الكبيرة، العمليات الأربع، والكسور البسيطة والأعشار',
    maxNumber: 99999,
    allowMultiplication: true,
    allowDivision: true,
    allowDecimals: true,
    allowedTypes: ['direct', 'missing', 'compare', 'double_half', 'complement', 'mul_10_100'],
    difficultyLabels: {
      1: 'درجة 1 — العمليات الأربع الأساسية',
      2: 'درجة 2 — الكسور البسيطة والأعشار',
      3: 'درجة 3 — أعداد كبيرة وحساب ذهني متقدم',
    },
  },
  5: {
    year: 5,
    label: 'السنة الخامسة',
    summary: 'الأعداد العشرية، الضرب والقسمة على 10 و100، التقريب، والعمليات المركبة',
    maxNumber: 999999,
    allowMultiplication: true,
    allowDivision: true,
    allowDecimals: true,
    allowedTypes: ['direct', 'missing', 'compare', 'mul_10_100', 'compound'],
    difficultyLabels: {
      1: 'درجة 1 — الأعشار والضرب في 10 و100',
      2: 'درجة 2 — القسمة العشرية والتقريب',
      3: 'درجة 3 — عمليات مركبة وتجميع',
    },
  },
  6: {
    year: 6,
    label: 'السنة السادسة',
    summary: 'الكسور والعشريات، النسب والمعدلات، وأولويات العمليات',
    maxNumber: 999999,
    allowMultiplication: true,
    allowDivision: true,
    allowDecimals: true,
    allowedTypes: ['direct', 'missing', 'compare', 'mul_10_100', 'compound'],
    difficultyLabels: {
      1: 'درجة 1 — النسب البسيطة وأولويات العمليات',
      2: 'درجة 2 — المعدلات والكسور العشرية',
      3: 'درجة 3 — تحدّي المناظرة (السنة السادسة)',
    },
  },
};

export const TUNISIAN_YEARS_LIST: ReadonlyArray<TunisianYear> = [1, 2, 3, 4, 5, 6];

export function detectTunisianYearFromLabel(levelLabel?: string | null): TunisianYear {
  if (!levelLabel) return 1;
  const text = levelLabel.trim().toLowerCase();
  const numMatch = text.match(/([1-6])/);
  if (numMatch) {
    return Number(numMatch[1]) as TunisianYear;
  }
  if (text.includes('الأولى') || text.includes('اولى') || text.includes('first')) return 1;
  if (text.includes('الثانية') || text.includes('ثانية') || text.includes('second')) return 2;
  if (text.includes('الثالثة') || text.includes('ثالثة') || text.includes('third')) return 3;
  if (text.includes('الرابعة') || text.includes('رابعة') || text.includes('fourth')) return 4;
  if (text.includes('الخامسة') || text.includes('خامسة') || text.includes('fifth')) return 5;
  if (text.includes('السادس') || text.includes('سادس') || text.includes('sixth')) return 6;
  return 1;
}
