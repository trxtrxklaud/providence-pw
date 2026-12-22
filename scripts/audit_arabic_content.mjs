import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const ACTIVITIES_FILE = 'src/features/holiday-book/data/activities.ts';
const ANTHEM_FILE = 'src/features/holiday-book/data/anthem.ts';
const OUTPUT_CSV = path.join('C:\\Users\\User\\voice_work', 'arabic-content-audit.csv');

function loadTsModule(relPath) {
  const full = path.join(ROOT, relPath);
  const src = fs.readFileSync(full, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', transpiled);
  fn(mod.exports, mod);
  return mod.exports;
}

const activitiesMod = loadTsModule(ACTIVITIES_FILE);
const anthemMod = loadTsModule(ANTHEM_FILE);

const records = [];
const addEntry = (id, file, text) => {
  if (typeof text === 'string' && text.trim().length > 0) {
    records.push({ id, file, text });
  }
};

// 1. 8 lessons
for (const lesson of activitiesMod.HOLIDAY_LESSONS || []) {
  addEntry(`lesson:${lesson.id}:subject`, ACTIVITIES_FILE, lesson.subject);
  addEntry(`lesson:${lesson.id}:title`, ACTIVITIES_FILE, lesson.title);
  addEntry(`lesson:${lesson.id}:desc`, ACTIVITIES_FILE, lesson.desc);
}

// 2. 73 activities
for (const act of activitiesMod.HOLIDAY_ACTIVITIES || []) {
  addEntry(`activity:${act.id}:question`, ACTIVITIES_FILE, act.question);
  addEntry(`activity:${act.id}:explain`, ACTIVITIES_FILE, act.explain);
  if (Array.isArray(act.choices)) {
    act.choices.forEach((c, idx) => addEntry(`activity:${act.id}:choice:${idx + 1}`, ACTIVITIES_FILE, c));
  }
  if (act.visual && act.visual.kind === 'scene' && act.visual.label) {
    addEntry(`activity:${act.id}:visual`, ACTIVITIES_FILE, act.visual.label);
  }
}

// 3. 9 words
(activitiesMod.HOLIDAY_WORDS || []).forEach((w, idx) => {
  addEntry(`word:${idx + 1}:hint`, ACTIVITIES_FILE, w.hint);
  addEntry(`word:${idx + 1}:label`, ACTIVITIES_FILE, w.label);
});

// 4. 8 behaviour sort scenes
(activitiesMod.HOLIDAY_SORT_SCENES || []).forEach((s, idx) => {
  addEntry(`sort:${idx + 1}:label`, ACTIVITIES_FILE, s.label);
});

// 5. Maze story (planned water maze text)
addEntry('maze:story', 'src/features/holiday-book/pages/HolidayBookPage.tsx', 'ساعد سليم على الوصول إلى الماء ليشرب.');
addEntry('maze:win', 'src/features/holiday-book/pages/HolidayBookPage.tsx', 'أحسنت! وصلت إلى الماء.');
addEntry('maze:wrong', 'src/features/holiday-book/pages/HolidayBookPage.tsx', 'حاول مرة أخرى.');

// 6. Anthem (read-only verbatim from source)
addEntry('anthem:title', ANTHEM_FILE, anthemMod.TUNISIA_ANTHEM_TITLE);
addEntry('anthem:name', ANTHEM_FILE, anthemMod.TUNISIA_ANTHEM_NAME);
addEntry('anthem:caption', ANTHEM_FILE, anthemMod.TUNISIA_ANTHEM_CAPTION);
(anthemMod.ANTHEM_FULL_SECTIONS || []).forEach((sec, si) => {
  addEntry(`anthem:sec:${si + 1}:title`, ANTHEM_FILE, sec.title);
  (sec.verses || []).forEach((verse, vi) => {
    addEntry(`anthem:sec:${si + 1}:verse:${vi + 1}:sadr`, ANTHEM_FILE, verse.sadr);
    addEntry(`anthem:sec:${si + 1}:verse:${vi + 1}:ajuz`, ANTHEM_FILE, verse.ajuz);
  });
});

// Audit rules
const findings = [];
const countsByIssue = {};

function report(id, file, original, issue, suggested, severity, action) {
  findings.push({ id, file, original, issue, suggested, severity, action });
  countsByIssue[issue] = (countsByIssue[issue] || 0) + 1;
}

const RULES = [
  {
    name: 'alif_maqsura_alladhi',
    regex: /(?<![\u0621-\u064A])الذى(?![\u0621-\u064A])/g,
    suggest: (s) => s.replace(/(?<![\u0621-\u064A])الذى(?![\u0621-\u064A])/g, 'الذي'),
    severity: 'high',
    action: 'fix_spelling',
  },
  {
    name: 'alif_maqsura_allati',
    regex: /(?<![\u0621-\u064A])التى(?![\u0621-\u064A])/g,
    suggest: (s) => s.replace(/(?<![\u0621-\u064A])التى(?![\u0621-\u064A])/g, 'التي'),
    severity: 'high',
    action: 'fix_spelling',
  },
  {
    name: 'alif_maqsura_fi',
    regex: /(?<![\u0621-\u064A])فى(?![\u0621-\u064A])/g,
    suggest: (s) => s.replace(/(?<![\u0621-\u064A])فى(?![\u0621-\u064A])/g, 'في'),
    severity: 'high',
    action: 'fix_spelling',
  },
  {
    name: 'hamza_ism',
    regex: /(?<![\u0621-\u064A])إسم(?![\u0621-\u064A])/g,
    suggest: (s) => s.replace(/(?<![\u0621-\u064A])إسم(?![\u0621-\u064A])/g, 'اسم'),
    severity: 'high',
    action: 'fix_spelling',
  },
  {
    name: 'insha_allah_joined',
    regex: /إنشاء\s+الله/g,
    suggest: (s) => s.replace(/إنشاء\s+الله/g, 'إن شاء الله'),
    severity: 'high',
    action: 'fix_spelling',
  },
  {
    name: 'hamza_ila_missing',
    regex: /(?<![\u0621-\u064A])الى(?![\u0621-\u064A])/g,
    suggest: (s) => s.replace(/(?<![\u0621-\u064A])الى(?![\u0621-\u064A])/g, 'إلى'),
    severity: 'high',
    action: 'fix_spelling',
  },
  {
    name: 'arabic_indic_digits',
    regex: /[\u0660-\u0669]/g,
    suggest: (s) => s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)),
    severity: 'high',
    action: 'convert_to_latin_digits',
  },
  {
    name: 'double_spaces',
    regex: / {2,}/g,
    suggest: (s) => s.replace(/ {2,}/g, ' '),
    severity: 'low',
    action: 'review_whitespace',
  },
  {
    name: 'space_before_punctuation',
    regex: /\s+[،؛؟!.]/g,
    suggest: (s) => s.replace(/\s+([،؛؟!.])/g, '$1'),
    severity: 'low',
    action: 'review_punctuation',
  },
  {
    name: 'latin_letters_in_arabic',
    regex: /[A-Za-z]{2,}/g,
    suggest: (s) => s,
    severity: 'medium',
    action: 'review_manual',
  },
  {
    name: 'repeated_word',
    regex: /\b([\u0621-\u064A]{3,})\s+\1\b/g,
    suggest: (s) => s,
    severity: 'info',
    action: 'review_repetition',
  },
  {
    name: 'ambiguous_diacritics_speech',
    regex: /(?<![\u0621-\u064A])(العطلة|المتحف|الرسم|الحساب|العدد|أكبر|أصغر|القراءة|مستشفى|شاطئ|ماء|هناء|إلى|على|مدرسة|الكتاب|مكتبة|أحمد|إن)(?![\u0621-\u064A])/g,
    suggest: (s) => s,
    severity: 'info',
    action: 'tts_dictionary_only',
  },
];

for (const rec of records) {
  for (const rule of RULES) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(rec.text)) {
      // Never auto-modify anthem or educational text; record for review
      const action = rec.file === ANTHEM_FILE ? 'keep_verbatim_anthem' : rule.action;
      report(rec.id, rec.file, rec.text, rule.name, rule.suggest(rec.text), rule.severity, action);
    }
  }
}

const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const csvLines = [
  'id,file,original,issue,suggested,severity,action',
  ...findings.map((f) =>
    [f.id, f.file, f.original, f.issue, f.suggested, f.severity, f.action].map(csvEscape).join(','),
  ),
];

fs.writeFileSync(OUTPUT_CSV, '\uFEFF' + csvLines.join('\n') + '\n', 'utf8');

console.log(
  JSON.stringify(
    {
      total_texts_scanned: records.length,
      lessons_count: (activitiesMod.HOLIDAY_LESSONS || []).length,
      activities_count: (activitiesMod.HOLIDAY_ACTIVITIES || []).length,
      words_count: (activitiesMod.HOLIDAY_WORDS || []).length,
      sort_scenes_count: (activitiesMod.HOLIDAY_SORT_SCENES || []).length,
      anthem_full_lines: (anthemMod.ANTHEM_FULL_SECTIONS || []).reduce((acc, section) => acc + (section.verses?.length || 0) * 2, 0),
      total_findings: findings.length,
      counts_by_issue: countsByIssue,
      output_csv: OUTPUT_CSV,
    },
    null,
    2,
  ),
);
