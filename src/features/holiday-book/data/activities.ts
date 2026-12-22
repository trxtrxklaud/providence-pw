// Auto-extracted verbatim from src/features/holiday-book/source/krs-l-Tl.html
// Educational text, questions, and correct answers are strictly preserved.
// Technical fixes applied: deterministic choice ordering, structured visual data (no raw innerHTML),
// zero missing external assets/*.mp3 calls, strict Latin 0-9 formatting.

export type HolidayVisual =
  | { kind: 'items'; items: string[] }
  | { kind: 'coins'; coins: Array<{ value: string; silver: boolean }> }
  | { kind: 'amount'; text: string }
  | { kind: 'scene'; emoji: string; label: string };

export interface HolidayBaseActivity {
  id: string;
  modeKey: string;
  lessonKey: string;
  orig: boolean;
  question: string;
  spoken: string;
  explain: string;
}

export interface HolidayChoiceActivity extends HolidayBaseActivity {
  type: 'choice';
  visual?: HolidayVisual;
  choices: string[];
  correctAnswer: string;
  correctIndex: number;
}

export interface HolidayGroupsActivity extends HolidayBaseActivity {
  type: 'groups';
  groups: Array<{ emoji: string; count: number }>;
  correctGroupIndex: number;
}

export interface HolidayAddActivity extends HolidayBaseActivity {
  type: 'add';
  emoji: string;
  initial: number;
  target: number;
  reference: number | null;
  unit: string;
}

export interface HolidayMultiActivity extends HolidayBaseActivity {
  type: 'multi';
  choices: string[];
  correctIndices: number[];
}

export type HolidayActivity =
  | HolidayChoiceActivity
  | HolidayGroupsActivity
  | HolidayAddActivity
  | HolidayMultiActivity;

export interface HolidayLesson {
  id: string;
  subject: string;
  title: string;
  icon: string;
  color: string;
  desc: string;
  exerciseMode: string;
}

export interface HolidayWordItem {
  hint: string;
  answer: string[];
  label: string;
}

export interface HolidaySortScene {
  emoji: string;
  label: string;
  good: boolean;
  orig: boolean;
}

export const HOLIDAY_LESSONS: HolidayLesson[] = [
  {
    "id": "compare",
    "subject": "الرياضيات",
    "title": "مقارنة المجموعات",
    "icon": "🦆",
    "color": "#f04e86",
    "desc": "أَزيد العناصر وأُنقصها وأَكتشف: أكثر أم أقل أم متساويتان؟",
    "exerciseMode": "compare"
  },
  {
    "id": "numbers123",
    "subject": "الرياضيات",
    "title": "الأعداد 1 - 2 - 3",
    "icon": "☀️",
    "color": "#1d7fe0",
    "desc": "أَعُدّ الشمس والنجوم والتفاحات، وأَرسم الأعداد وأَكتبها.",
    "exerciseMode": "count"
  },
  {
    "id": "numbers15",
    "subject": "الرياضيات",
    "title": "الأعداد من 1 إلى 5",
    "icon": "🚗",
    "color": "#f07f13",
    "desc": "أَعُدّ السيارات والقطط والدعسوقات والعصافير.",
    "exerciseMode": "count"
  },
  {
    "id": "numbers45",
    "subject": "الرياضيات",
    "title": "الأعداد 4 - 5",
    "icon": "✏️",
    "color": "#7440e0",
    "desc": "أُكمل العناصر لأحصل على 4 و5، وأَكتبهما على السطر.",
    "exerciseMode": "count"
  },
  {
    "id": "coins",
    "subject": "الرياضيات",
    "title": "القطع النقدية والمبالغ المالية",
    "icon": "🪙",
    "color": "#d9a50f",
    "desc": "أَجمع قطع 1 و2 و5 مليمات وأَصنع المبلغ المطلوب.",
    "exerciseMode": "coins"
  },
  {
    "id": "puzzles",
    "subject": "ركن الإبداع",
    "title": "الإبداع والألغاز الممتعة",
    "icon": "🧩",
    "color": "#e83e3e",
    "desc": "أُلوّن الزهرة بالأرقام، وأُكمل الكلمات، وأَعبر المتاهة.",
    "exerciseMode": "puzzles"
  },
  {
    "id": "art",
    "subject": "التربية التشكيلية",
    "title": "أُلوّن وأُبدع",
    "icon": "🎨",
    "color": "#0a9c92",
    "desc": "منظر الشتاء والقبعة ورسم حر بألواني الجميلة.",
    "exerciseMode": "coloring"
  },
  {
    "id": "behaviour",
    "subject": "التربية الإسلامية",
    "title": "الآداب والسلوك الحسن",
    "icon": "😊",
    "color": "#159a5c",
    "desc": "أُصنّف السلوك حسنًا أو سيئًا، وأَتعلّم النظافة والوضوء.",
    "exerciseMode": "behaviour"
  }
];

export const HOLIDAY_ACTIVITIES: HolidayActivity[] = [
  {
    "id": "hb-count-1",
    "modeKey": "count",
    "lessonKey": "numbers123",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الشمس؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الشمس؟",
    "explain": "العدد هو 1",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "☀️"
      ]
    },
    "choices": [
      "2",
      "3",
      "1"
    ],
    "correctAnswer": "1",
    "correctIndex": 2
  },
  {
    "id": "hb-count-2",
    "modeKey": "count",
    "lessonKey": "numbers123",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد النجوم؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد النجوم؟",
    "explain": "العدد هو 3",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "⭐",
        "⭐",
        "⭐"
      ]
    },
    "choices": [
      "4",
      "3",
      "2"
    ],
    "correctAnswer": "3",
    "correctIndex": 1
  },
  {
    "id": "hb-count-3",
    "modeKey": "count",
    "lessonKey": "numbers123",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد التفاحات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد التفاحات؟",
    "explain": "العدد هو 2",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🍎",
        "🍎"
      ]
    },
    "choices": [
      "3",
      "2",
      "1"
    ],
    "correctAnswer": "2",
    "correctIndex": 1
  },
  {
    "id": "hb-count-4",
    "modeKey": "count",
    "lessonKey": "numbers45",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الأقلام؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الأقلام؟",
    "explain": "العدد هو 4",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "✏️",
        "✏️",
        "✏️",
        "✏️"
      ]
    },
    "choices": [
      "5",
      "4",
      "3"
    ],
    "correctAnswer": "4",
    "correctIndex": 1
  },
  {
    "id": "hb-count-5",
    "modeKey": "count",
    "lessonKey": "numbers45",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الفراولة؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الفراولة؟",
    "explain": "العدد هو 5",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🍓",
        "🍓",
        "🍓",
        "🍓",
        "🍓"
      ]
    },
    "choices": [
      "5",
      "4",
      "6"
    ],
    "correctAnswer": "5",
    "correctIndex": 0
  },
  {
    "id": "hb-count-6",
    "modeKey": "count",
    "lessonKey": "numbers45",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد النحلات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد النحلات؟",
    "explain": "العدد هو 4",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐝",
        "🐝",
        "🐝",
        "🐝"
      ]
    },
    "choices": [
      "3",
      "4",
      "5"
    ],
    "correctAnswer": "4",
    "correctIndex": 1
  },
  {
    "id": "hb-count-7",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد السيارات الحمراء؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد السيارات الحمراء؟",
    "explain": "العدد هو 4",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🚗",
        "🚗",
        "🚗",
        "🚗"
      ]
    },
    "choices": [
      "4",
      "5",
      "3"
    ],
    "correctAnswer": "4",
    "correctIndex": 0
  },
  {
    "id": "hb-count-8",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد السيارات الزرقاء؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد السيارات الزرقاء؟",
    "explain": "العدد هو 3",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🚙",
        "🚙",
        "🚙"
      ]
    },
    "choices": [
      "4",
      "3",
      "2"
    ],
    "correctAnswer": "3",
    "correctIndex": 1
  },
  {
    "id": "hb-count-9",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد السيارات الصفراء؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد السيارات الصفراء؟",
    "explain": "العدد هو 5",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🚕",
        "🚕",
        "🚕",
        "🚕",
        "🚕"
      ]
    },
    "choices": [
      "6",
      "4",
      "5"
    ],
    "correctAnswer": "5",
    "correctIndex": 2
  },
  {
    "id": "hb-count-10",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد القطط؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد القطط؟",
    "explain": "العدد هو 1",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐱"
      ]
    },
    "choices": [
      "1",
      "2",
      "3"
    ],
    "correctAnswer": "1",
    "correctIndex": 0
  },
  {
    "id": "hb-count-11",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد القطط؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد القطط؟",
    "explain": "العدد هو 3",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐱",
        "🐱",
        "🐱"
      ]
    },
    "choices": [
      "4",
      "3",
      "2"
    ],
    "correctAnswer": "3",
    "correctIndex": 1
  },
  {
    "id": "hb-count-12",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد القطط؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد القطط؟",
    "explain": "العدد هو 4",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐱",
        "🐱",
        "🐱",
        "🐱"
      ]
    },
    "choices": [
      "5",
      "4",
      "3"
    ],
    "correctAnswer": "4",
    "correctIndex": 1
  },
  {
    "id": "hb-count-13",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الدعسوقات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الدعسوقات؟",
    "explain": "العدد هو 5",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐞",
        "🐞",
        "🐞",
        "🐞",
        "🐞"
      ]
    },
    "choices": [
      "5",
      "4",
      "6"
    ],
    "correctAnswer": "5",
    "correctIndex": 0
  },
  {
    "id": "hb-count-14",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد العصافير؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد العصافير؟",
    "explain": "العدد هو 1",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐦"
      ]
    },
    "choices": [
      "3",
      "2",
      "1"
    ],
    "correctAnswer": "1",
    "correctIndex": 2
  },
  {
    "id": "hb-count-15",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": true,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد العصافير؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد العصافير؟",
    "explain": "العدد هو 3",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐦",
        "🐦",
        "🐦"
      ]
    },
    "choices": [
      "4",
      "3",
      "2"
    ],
    "correctAnswer": "3",
    "correctIndex": 1
  },
  {
    "id": "hb-count-16",
    "modeKey": "count",
    "lessonKey": "numbers123",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد البالونات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد البالونات؟",
    "explain": "العدد هو 3",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🎈",
        "🎈",
        "🎈"
      ]
    },
    "choices": [
      "4",
      "2",
      "3"
    ],
    "correctAnswer": "3",
    "correctIndex": 2
  },
  {
    "id": "hb-count-17",
    "modeKey": "count",
    "lessonKey": "numbers123",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد البرتقالات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد البرتقالات؟",
    "explain": "العدد هو 2",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🍊",
        "🍊"
      ]
    },
    "choices": [
      "2",
      "1",
      "3"
    ],
    "correctAnswer": "2",
    "correctIndex": 0
  },
  {
    "id": "hb-count-18",
    "modeKey": "count",
    "lessonKey": "numbers123",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد زهرات عباد الشمس؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد زهرات عباد الشمس؟",
    "explain": "العدد هو 1",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🌻"
      ]
    },
    "choices": [
      "2",
      "1",
      "3"
    ],
    "correctAnswer": "1",
    "correctIndex": 1
  },
  {
    "id": "hb-count-19",
    "modeKey": "count",
    "lessonKey": "numbers123",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الصيصان؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الصيصان؟",
    "explain": "العدد هو 3",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐥",
        "🐥",
        "🐥"
      ]
    },
    "choices": [
      "3",
      "4",
      "2"
    ],
    "correctAnswer": "3",
    "correctIndex": 0
  },
  {
    "id": "hb-count-20",
    "modeKey": "count",
    "lessonKey": "numbers45",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الموزات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الموزات؟",
    "explain": "العدد هو 4",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🍌",
        "🍌",
        "🍌",
        "🍌"
      ]
    },
    "choices": [
      "4",
      "3",
      "5"
    ],
    "correctAnswer": "4",
    "correctIndex": 0
  },
  {
    "id": "hb-count-21",
    "modeKey": "count",
    "lessonKey": "numbers45",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الأسماك؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الأسماك؟",
    "explain": "العدد هو 5",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐟",
        "🐟",
        "🐟",
        "🐟",
        "🐟"
      ]
    },
    "choices": [
      "4",
      "5",
      "6"
    ],
    "correctAnswer": "5",
    "correctIndex": 1
  },
  {
    "id": "hb-count-22",
    "modeKey": "count",
    "lessonKey": "numbers45",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الفراشات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الفراشات؟",
    "explain": "العدد هو 5",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🦋",
        "🦋",
        "🦋",
        "🦋",
        "🦋"
      ]
    },
    "choices": [
      "4",
      "6",
      "5"
    ],
    "correctAnswer": "5",
    "correctIndex": 2
  },
  {
    "id": "hb-count-23",
    "modeKey": "count",
    "lessonKey": "numbers45",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الإجاصات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الإجاصات؟",
    "explain": "العدد هو 4",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🍐",
        "🍐",
        "🍐",
        "🍐"
      ]
    },
    "choices": [
      "5",
      "4",
      "3"
    ],
    "correctAnswer": "4",
    "correctIndex": 1
  },
  {
    "id": "hb-count-24",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد البالونات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد البالونات؟",
    "explain": "العدد هو 5",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🎈",
        "🎈",
        "🎈",
        "🎈",
        "🎈"
      ]
    },
    "choices": [
      "5",
      "4",
      "6"
    ],
    "correctAnswer": "5",
    "correctIndex": 0
  },
  {
    "id": "hb-count-25",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الأرانب؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الأرانب؟",
    "explain": "العدد هو 2",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🐰",
        "🐰"
      ]
    },
    "choices": [
      "1",
      "2",
      "3"
    ],
    "correctAnswer": "2",
    "correctIndex": 1
  },
  {
    "id": "hb-count-26",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد المثلجات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد المثلجات؟",
    "explain": "العدد هو 4",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🍦",
        "🍦",
        "🍦",
        "🍦"
      ]
    },
    "choices": [
      "3",
      "5",
      "4"
    ],
    "correctAnswer": "4",
    "correctIndex": 2
  },
  {
    "id": "hb-count-27",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الكرات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الكرات؟",
    "explain": "العدد هو 3",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "⚽",
        "⚽",
        "⚽"
      ]
    },
    "choices": [
      "2",
      "4",
      "3"
    ],
    "correctAnswer": "3",
    "correctIndex": 2
  },
  {
    "id": "hb-count-28",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الورود؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد الورود؟",
    "explain": "العدد هو 5",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🌸",
        "🌸",
        "🌸",
        "🌸",
        "🌸"
      ]
    },
    "choices": [
      "5",
      "6",
      "4"
    ],
    "correctAnswer": "5",
    "correctIndex": 0
  },
  {
    "id": "hb-count-29",
    "modeKey": "count",
    "lessonKey": "numbers15",
    "orig": false,
    "question": "أَعُدّ وأُلوّن العدد المناسب: كم عدد البطات؟",
    "spoken": "أَعُدّ وأُلوّن العدد المناسب: كم عدد البطات؟",
    "explain": "العدد هو 4",
    "type": "choice",
    "visual": {
      "kind": "items",
      "items": [
        "🦆",
        "🦆",
        "🦆",
        "🦆"
      ]
    },
    "choices": [
      "3",
      "4",
      "5"
    ],
    "correctAnswer": "4",
    "correctIndex": 1
  },
  {
    "id": "hb-compare-30",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": true,
    "question": "أُلوّن المجموعة التي تحتوي على عناصر أكثر 🦆",
    "spoken": "أُلوّن المجموعة التي تحتوي على عناصر أكثر",
    "explain": "",
    "type": "groups",
    "groups": [
      {
        "emoji": "🦆",
        "count": 2
      },
      {
        "emoji": "🦆",
        "count": 4
      }
    ],
    "correctGroupIndex": 1
  },
  {
    "id": "hb-compare-31",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": true,
    "question": "أُحيط بدائرة المجموعة التي تحتوي على عناصر أقل 🍓",
    "spoken": "أُحيط بدائرة المجموعة التي تحتوي على عناصر أقل",
    "explain": "",
    "type": "groups",
    "groups": [
      {
        "emoji": "🍓",
        "count": 3
      },
      {
        "emoji": "🍓",
        "count": 7
      }
    ],
    "correctGroupIndex": 0
  },
  {
    "id": "hb-compare-32",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": true,
    "question": "أَرسم نجومًا حتى تتساوى المجموعتان: الأولى فيها 4 نجوم ⭐",
    "spoken": "أَرسم نجومًا حتى تتساوى المجموعتان: الأولى فيها أربعة نجوم",
    "explain": "",
    "type": "add",
    "emoji": "⭐",
    "initial": 2,
    "target": 4,
    "reference": 4,
    "unit": "نجوم"
  },
  {
    "id": "hb-compare-33",
    "modeKey": "compare",
    "lessonKey": "numbers45",
    "orig": true,
    "question": "أُكمل رسم العناصر لأحصل على 5 تفاحات 🍎",
    "spoken": "أُكمل رسم العناصر لأحصل على خمس تفاحات",
    "explain": "",
    "type": "add",
    "emoji": "🍎",
    "initial": 3,
    "target": 5,
    "reference": null,
    "unit": "تفاحات"
  },
  {
    "id": "hb-compare-34",
    "modeKey": "compare",
    "lessonKey": "numbers45",
    "orig": true,
    "question": "أُكمل رسم العناصر لأحصل على 4 نجوم ⭐",
    "spoken": "أُكمل رسم العناصر لأحصل على أربعة نجوم",
    "explain": "",
    "type": "add",
    "emoji": "⭐",
    "initial": 2,
    "target": 4,
    "reference": null,
    "unit": "نجوم"
  },
  {
    "id": "hb-compare-35",
    "modeKey": "compare",
    "lessonKey": "numbers123",
    "orig": true,
    "question": "أَرسم حسب العدد المطلوب: قلبان ❤️",
    "spoken": "أَرسم قلبين",
    "explain": "",
    "type": "add",
    "emoji": "❤️",
    "initial": 0,
    "target": 2,
    "reference": null,
    "unit": "قلوب"
  },
  {
    "id": "hb-compare-36",
    "modeKey": "compare",
    "lessonKey": "numbers123",
    "orig": true,
    "question": "أَرسم حسب العدد المطلوب: 3 كرات ⚽",
    "spoken": "أَرسم ثلاث كرات",
    "explain": "",
    "type": "add",
    "emoji": "⚽",
    "initial": 0,
    "target": 3,
    "reference": null,
    "unit": "كرات"
  },
  {
    "id": "hb-compare-37",
    "modeKey": "compare",
    "lessonKey": "numbers123",
    "orig": true,
    "question": "أَرسم حسب العدد المطلوب: وردة واحدة 🌸",
    "spoken": "أَرسم وردة واحدة",
    "explain": "",
    "type": "add",
    "emoji": "🌸",
    "initial": 0,
    "target": 1,
    "reference": null,
    "unit": "ورود"
  },
  {
    "id": "hb-compare-38",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": false,
    "question": "أَختار المجموعة التي تحتوي على عناصر أكثر 🎈",
    "spoken": "أَختار المجموعة التي تحتوي على عناصر أكثر",
    "explain": "",
    "type": "groups",
    "groups": [
      {
        "emoji": "🎈",
        "count": 5
      },
      {
        "emoji": "🎈",
        "count": 3
      }
    ],
    "correctGroupIndex": 0
  },
  {
    "id": "hb-compare-39",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": false,
    "question": "أَختار المجموعة التي تحتوي على عناصر أقل 🐟",
    "spoken": "أَختار المجموعة التي تحتوي على عناصر أقل",
    "explain": "",
    "type": "groups",
    "groups": [
      {
        "emoji": "🐟",
        "count": 2
      },
      {
        "emoji": "🐟",
        "count": 6
      }
    ],
    "correctGroupIndex": 0
  },
  {
    "id": "hb-compare-40",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": false,
    "question": "أَختار المجموعة التي تحتوي على عناصر أكثر 🍎",
    "spoken": "أَختار المجموعة التي تحتوي على عناصر أكثر",
    "explain": "",
    "type": "groups",
    "groups": [
      {
        "emoji": "🍎",
        "count": 3
      },
      {
        "emoji": "🍎",
        "count": 6
      }
    ],
    "correctGroupIndex": 1
  },
  {
    "id": "hb-compare-41",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": false,
    "question": "أَختار العلامة المناسبة بين العددين ⭐: 4 ___ 2",
    "spoken": "أَختار العلامة المناسبة بين أربعة واثنين",
    "explain": "4 أكبر من 2",
    "type": "choice",
    "visual": {
      "kind": "amount",
      "text": "4   ؟   2"
    },
    "choices": [
      ">",
      "<",
      "="
    ],
    "correctAnswer": ">",
    "correctIndex": 0
  },
  {
    "id": "hb-compare-42",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": false,
    "question": "أَختار العلامة المناسبة بين العددين 🍓: 3 ___ 7",
    "spoken": "أَختار العلامة المناسبة بين ثلاثة وسبعة",
    "explain": "3 أصغر من 7",
    "type": "choice",
    "visual": {
      "kind": "amount",
      "text": "3   ؟   7"
    },
    "choices": [
      ">",
      "<",
      "="
    ],
    "correctAnswer": "<",
    "correctIndex": 1
  },
  {
    "id": "hb-compare-43",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": false,
    "question": "أَختار العلامة المناسبة بين العددين 🎈: 5 ___ 5",
    "spoken": "أَختار العلامة المناسبة بين خمسة وخمسة",
    "explain": "5 يساوي 5",
    "type": "choice",
    "visual": {
      "kind": "amount",
      "text": "5   ؟   5"
    },
    "choices": [
      ">",
      "<",
      "="
    ],
    "correctAnswer": "=",
    "correctIndex": 2
  },
  {
    "id": "hb-compare-44",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": false,
    "question": "أُضيف عناصر حتى تتساوى المجموعتان: الأولى فيها 5 بالونات 🎈",
    "spoken": "أُضيف بالونات حتى تتساوى المجموعتان: الأولى فيها خمسة بالونات",
    "explain": "",
    "type": "add",
    "emoji": "🎈",
    "initial": 3,
    "target": 5,
    "reference": 5,
    "unit": "بالونات"
  },
  {
    "id": "hb-compare-45",
    "modeKey": "compare",
    "lessonKey": "compare",
    "orig": false,
    "question": "أُكمل العناصر لأحصل على العدد المطلوب: 6 أسماك 🐟",
    "spoken": "أُكمل العناصر لأحصل على ست أسماك",
    "explain": "",
    "type": "add",
    "emoji": "🐟",
    "initial": 4,
    "target": 6,
    "reference": null,
    "unit": "أسماك"
  },
  {
    "id": "hb-coins-46",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": true,
    "question": "ما هذا؟ قطعة نقدية أم مبلغ مالي؟",
    "spoken": "ما هذا؟ قطعة نقدية أم مبلغ مالي؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "5",
          "silver": false
        }
      ]
    },
    "choices": [
      "قطعة نقدية 🪙",
      "مبلغ مالي 💵"
    ],
    "correctAnswer": "قطعة نقدية 🪙",
    "correctIndex": 0
  },
  {
    "id": "hb-coins-47",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": true,
    "question": "ما هذا؟ قطعة نقدية أم مبلغ مالي؟",
    "spoken": "ما هذا؟ قطعة نقدية أم مبلغ مالي؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "amount",
      "text": "5 مي"
    },
    "choices": [
      "قطعة نقدية 🪙",
      "مبلغ مالي 💵"
    ],
    "correctAnswer": "مبلغ مالي 💵",
    "correctIndex": 1
  },
  {
    "id": "hb-coins-48",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": true,
    "question": "ما اسم هذه القطعة النقدية؟",
    "spoken": "ما اسم هذه القطعة النقدية؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "1",
          "silver": true
        }
      ]
    },
    "choices": [
      "مليم واحد",
      "مليمان",
      "خمسة مليمات"
    ],
    "correctAnswer": "مليم واحد",
    "correctIndex": 0
  },
  {
    "id": "hb-coins-49",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": true,
    "question": "ما اسم هذه القطعة النقدية؟",
    "spoken": "ما اسم هذه القطعة النقدية؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "2",
          "silver": true
        }
      ]
    },
    "choices": [
      "مليم واحد",
      "مليمان",
      "خمسة مليمات"
    ],
    "correctAnswer": "مليمان",
    "correctIndex": 1
  },
  {
    "id": "hb-coins-50",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": true,
    "question": "ما اسم هذه القطعة النقدية؟",
    "spoken": "ما اسم هذه القطعة النقدية؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "5",
          "silver": false
        }
      ]
    },
    "choices": [
      "مليم واحد",
      "مليمان",
      "خمسة مليمات"
    ],
    "correctAnswer": "خمسة مليمات",
    "correctIndex": 2
  },
  {
    "id": "hb-coins-51",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": true,
    "question": "أيّهما أُحيط بدائرة؟ ⭕",
    "spoken": "أيّهما أُحيط بدائرة؟ القطعة النقدية أم المبلغ المالي؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "2",
          "silver": true
        }
      ]
    },
    "choices": [
      "القطعة 2",
      "3 مي"
    ],
    "correctAnswer": "القطعة 2",
    "correctIndex": 0
  },
  {
    "id": "hb-coins-52",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": true,
    "question": "ماذا تُسمّى «4 مي»؟",
    "spoken": "ماذا تُسمّى أربعة مليمات؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "amount",
      "text": "4 مي"
    },
    "choices": [
      "قطعة نقدية",
      "مبلغًا ماليًا"
    ],
    "correctAnswer": "مبلغًا ماليًا",
    "correctIndex": 1
  },
  {
    "id": "hb-coins-53",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": true,
    "question": "أُكمل: تُسمّى قطعًا نقدية و… في دائرة ⭕",
    "spoken": "أُكمل: تُسمّى قطعًا نقدية و… في دائرة",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "1",
          "silver": true
        },
        {
          "value": "2",
          "silver": true
        },
        {
          "value": "5",
          "silver": false
        }
      ]
    },
    "choices": [
      "نضعها",
      "لا نضعها"
    ],
    "correctAnswer": "نضعها",
    "correctIndex": 0
  },
  {
    "id": "hb-coins-54",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": false,
    "question": "كم يساوي المبلغ؟ 2 مي + 2 مي = ؟",
    "spoken": "كم يساوي اثنان زائد اثنين؟",
    "explain": "2 + 2 = 4 مي",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "2",
          "silver": true
        },
        {
          "value": "2",
          "silver": true
        }
      ]
    },
    "choices": [
      "3 مي",
      "4 مي",
      "5 مي"
    ],
    "correctAnswer": "4 مي",
    "correctIndex": 1
  },
  {
    "id": "hb-coins-55",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": false,
    "question": "كم يساوي المبلغ؟ 5 مي + 1 مي = ؟",
    "spoken": "كم يساوي خمسة زائد واحد؟",
    "explain": "5 + 1 = 6 مي",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "5",
          "silver": false
        },
        {
          "value": "1",
          "silver": true
        }
      ]
    },
    "choices": [
      "5 مي",
      "6 مي",
      "7 مي"
    ],
    "correctAnswer": "6 مي",
    "correctIndex": 1
  },
  {
    "id": "hb-coins-56",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": false,
    "question": "كم يساوي المبلغ؟ 5 مي + 2 مي = ؟",
    "spoken": "كم يساوي خمسة زائد اثنين؟",
    "explain": "5 + 2 = 7 مي",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "5",
          "silver": false
        },
        {
          "value": "2",
          "silver": true
        }
      ]
    },
    "choices": [
      "6 مي",
      "7 مي",
      "8 مي"
    ],
    "correctAnswer": "7 مي",
    "correctIndex": 1
  },
  {
    "id": "hb-coins-57",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": false,
    "question": "بأيّ قطعٍ أَصنع مبلغًا قدره 4 مي؟",
    "spoken": "بأيّ قطعٍ أَصنع مبلغًا قدره أربعة مليمات؟",
    "explain": "2 + 2 = 4 مي",
    "type": "choice",
    "visual": {
      "kind": "amount",
      "text": "4 مي"
    },
    "choices": [
      "2 + 2",
      "5 + 1",
      "2 + 1"
    ],
    "correctAnswer": "2 + 2",
    "correctIndex": 0
  },
  {
    "id": "hb-coins-58",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": false,
    "question": "بأيّ قطعٍ أَصنع مبلغًا قدره 3 مي؟",
    "spoken": "بأيّ قطعٍ أَصنع مبلغًا قدره ثلاثة مليمات؟",
    "explain": "2 + 1 = 3 مي",
    "type": "choice",
    "visual": {
      "kind": "amount",
      "text": "3 مي"
    },
    "choices": [
      "5",
      "2 + 1",
      "2 + 2"
    ],
    "correctAnswer": "2 + 1",
    "correctIndex": 1
  },
  {
    "id": "hb-coins-59",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": false,
    "question": "ماذا تُسمّى «7 مي»؟",
    "spoken": "ماذا تُسمّى سبعة مليمات؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "amount",
      "text": "7 مي"
    },
    "choices": [
      "قطعة نقدية",
      "مبلغًا ماليًا"
    ],
    "correctAnswer": "مبلغًا ماليًا",
    "correctIndex": 1
  },
  {
    "id": "hb-coins-60",
    "modeKey": "coins",
    "lessonKey": "coins",
    "orig": false,
    "question": "أيّ قطعةٍ أكبرُ قيمةً؟",
    "spoken": "أيّ قطعةٍ أكبرُ قيمةً؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "coins",
      "coins": [
        {
          "value": "2",
          "silver": true
        },
        {
          "value": "5",
          "silver": false
        }
      ]
    },
    "choices": [
      "قطعة 2",
      "قطعة 5"
    ],
    "correctAnswer": "قطعة 5",
    "correctIndex": 1
  },
  {
    "id": "hb-behaviour-61",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": true,
    "question": "أَختار الوجه المناسب: 😊 للسلوك الحسن و☹️ للسلوك السيئ",
    "spoken": "الاستئذان قبل الدخول. هل هو سلوك حسن أم سيئ؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🚪✋",
      "label": "الاستئذان"
    },
    "choices": [
      "😊",
      "☹️"
    ],
    "correctAnswer": "😊",
    "correctIndex": 0
  },
  {
    "id": "hb-behaviour-62",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": true,
    "question": "أَختار الوجه المناسب: 😊 للسلوك الحسن و☹️ للسلوك السيئ",
    "spoken": "رمي الأوساخ على الأرض. هل هو سلوك حسن أم سيئ؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🗑️🍌",
      "label": "رمي الأوساخ"
    },
    "choices": [
      "😊",
      "☹️"
    ],
    "correctAnswer": "☹️",
    "correctIndex": 1
  },
  {
    "id": "hb-behaviour-63",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": true,
    "question": "أَختار الوجه المناسب: 😊 للسلوك الحسن و☹️ للسلوك السيئ",
    "spoken": "غسل اليدين بالماء والصابون. هل هو سلوك حسن أم سيئ؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🧼👐💧",
      "label": "غسل اليدين"
    },
    "choices": [
      "😊",
      "☹️"
    ],
    "correctAnswer": "😊",
    "correctIndex": 0
  },
  {
    "id": "hb-behaviour-64",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": true,
    "question": "أُحيط بدائرة ما أَستعمله لنظافة جسمي ووضوئي 🫧",
    "spoken": "أُحيط بدائرة كل ما أَستعمله لنظافة جسمي ووضوئي، ثم أَضغط زر التحقق",
    "explain": "",
    "type": "multi",
    "choices": [
      "🧻 منشفة",
      "🔨 مطرقة",
      "🧼 صابون",
      "🪥 فرشاة ومعجون"
    ],
    "correctIndices": [
      0,
      2,
      3
    ]
  },
  {
    "id": "hb-behaviour-65",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": true,
    "question": "أَختار البطاقة التي تحمل القول الصحيح عند البدء بالأكل 🍽️",
    "spoken": "أَختار البطاقة التي تحمل القول الصحيح عند البدء بالأكل",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🍲",
      "label": ""
    },
    "choices": [
      "الحمد لله",
      "بسم الله"
    ],
    "correctAnswer": "بسم الله",
    "correctIndex": 1
  },
  {
    "id": "hb-behaviour-66",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": false,
    "question": "ماذا نقول بعد الانتهاء من الأكل؟ 🍽️",
    "spoken": "ماذا نقول بعد الانتهاء من الأكل؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "😋",
      "label": ""
    },
    "choices": [
      "الحمد لله",
      "بسم الله"
    ],
    "correctAnswer": "الحمد لله",
    "correctIndex": 0
  },
  {
    "id": "hb-behaviour-67",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": false,
    "question": "أَختار الوجه المناسب: 😊 للسلوك الحسن و☹️ للسلوك السيئ",
    "spoken": "رمي القمامة في السلة. هل هو سلوك حسن أم سيئ؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🗑️✨",
      "label": "رمي القمامة في السلة"
    },
    "choices": [
      "😊",
      "☹️"
    ],
    "correctAnswer": "😊",
    "correctIndex": 0
  },
  {
    "id": "hb-behaviour-68",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": false,
    "question": "أَختار الوجه المناسب: 😊 للسلوك الحسن و☹️ للسلوك السيئ",
    "spoken": "مساعدة صديق سقط على الأرض. هل هو سلوك حسن أم سيئ؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🤝💛",
      "label": "مساعدة صديق"
    },
    "choices": [
      "😊",
      "☹️"
    ],
    "correctAnswer": "😊",
    "correctIndex": 0
  },
  {
    "id": "hb-behaviour-69",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": false,
    "question": "أَختار الوجه المناسب: 😊 للسلوك الحسن و☹️ للسلوك السيئ",
    "spoken": "دفع الصديق وإيذاؤه. هل هو سلوك حسن أم سيئ؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "😢👋",
      "label": "دفع صديق"
    },
    "choices": [
      "😊",
      "☹️"
    ],
    "correctAnswer": "☹️",
    "correctIndex": 1
  },
  {
    "id": "hb-behaviour-70",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": false,
    "question": "أَختار الوجه المناسب: 😊 للسلوك الحسن و☹️ للسلوك السيئ",
    "spoken": "ترتيب الألعاب بعد اللعب. هل هو سلوك حسن أم سيئ؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🧸📦",
      "label": "ترتيب الألعاب"
    },
    "choices": [
      "😊",
      "☹️"
    ],
    "correctAnswer": "😊",
    "correctIndex": 0
  },
  {
    "id": "hb-behaviour-71",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": false,
    "question": "أَختار الوجه المناسب: 😊 للسلوك الحسن و☹️ للسلوك السيئ",
    "spoken": "غسل الأسنان كل يوم. هل هو سلوك حسن أم سيئ؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🪥😁",
      "label": "غسل الأسنان"
    },
    "choices": [
      "😊",
      "☹️"
    ],
    "correctAnswer": "😊",
    "correctIndex": 0
  },
  {
    "id": "hb-behaviour-72",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": false,
    "question": "ماذا نقول عندما يعطينا أحد شيئًا؟ 🎁",
    "spoken": "ماذا نقول عندما يعطينا أحد شيئا؟",
    "explain": "",
    "type": "choice",
    "visual": {
      "kind": "scene",
      "emoji": "🎁",
      "label": ""
    },
    "choices": [
      "شكرًا",
      "لا أريد"
    ],
    "correctAnswer": "شكرًا",
    "correctIndex": 0
  },
  {
    "id": "hb-behaviour-73",
    "modeKey": "behaviour",
    "lessonKey": "behaviour",
    "orig": false,
    "question": "أُحيط بدائرة ما أَستعمله لنظافة جسمي ووضوئي 🫧",
    "spoken": "أُحيط بدائرة كل ما أَستعمله لنظافة جسمي ووضوئي، ثم أَضغط زر التحقق",
    "explain": "",
    "type": "multi",
    "choices": [
      "💧 ماء",
      "📚 كتاب",
      "🧼 صابون",
      "✂️ مقص"
    ],
    "correctIndices": [
      0,
      2
    ]
  }
];

export const HOLIDAY_WORDS: HolidayWordItem[] = [
  {
    "hint": "مَـ…ـءٌ 💧",
    "answer": [
      "ماء"
    ],
    "label": "ماء"
  },
  {
    "hint": "بَـ…ـبٌ 🚪",
    "answer": [
      "باب"
    ],
    "label": "باب"
  },
  {
    "hint": "خمسة … 🪙 (قطعة 5)",
    "answer": [
      "مليمات",
      "خمسة مليمات"
    ],
    "label": "مليمات"
  },
  {
    "hint": "مليـ… واحد 🪙 (قطعة 1)",
    "answer": [
      "مليم",
      "مليم واحد"
    ],
    "label": "مليم"
  },
  {
    "hint": "شَـ…ـسٌ ☀️",
    "answer": [
      "شمس"
    ],
    "label": "شمس"
  },
  {
    "hint": "قَـ…ـرٌ 🌙",
    "answer": [
      "قمر"
    ],
    "label": "قمر"
  },
  {
    "hint": "نَـ…ـمٌ ⭐",
    "answer": [
      "نجم"
    ],
    "label": "نجم"
  },
  {
    "hint": "كَـ…ـابٌ 📚",
    "answer": [
      "كتاب"
    ],
    "label": "كتاب"
  },
  {
    "hint": "وَـ…ـدَةٌ 🌸",
    "answer": [
      "وردة"
    ],
    "label": "وردة"
  }
];

export const HOLIDAY_SORT_SCENES: HolidaySortScene[] = [
  {
    "emoji": "🚪✋",
    "label": "الاستئذان قبل الدخول",
    "good": true,
    "orig": true
  },
  {
    "emoji": "🗑️🍌",
    "label": "رمي الأوساخ على الأرض",
    "good": false,
    "orig": true
  },
  {
    "emoji": "🧼👐",
    "label": "غسل اليدين بالماء والصابون",
    "good": true,
    "orig": true
  },
  {
    "emoji": "🍲🙏",
    "label": "قول «بسم الله» قبل الأكل",
    "good": true,
    "orig": true
  },
  {
    "emoji": "🗑️✨",
    "label": "رمي القمامة في السلة",
    "good": true,
    "orig": false
  },
  {
    "emoji": "🤝💛",
    "label": "مساعدة صديق",
    "good": true,
    "orig": false
  },
  {
    "emoji": "😢👋",
    "label": "دفع صديق وإيذاؤه",
    "good": false,
    "orig": false
  },
  {
    "emoji": "🧸📦",
    "label": "ترتيب الألعاب بعد اللعب",
    "good": true,
    "orig": false
  }
];

export const HOLIDAY_MAZE: string[] = [
  "###########",
  "#....#....#",
  "#.##.#.##.#",
  "#.#.......#",
  "#.#.#####.#",
  "#...#.....#",
  "###.#.###.#",
  "#.....#...#",
  "###########"
];
