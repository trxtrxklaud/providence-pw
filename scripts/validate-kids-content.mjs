#!/usr/bin/env node
/**
 * Phase 2D validator — checks all kids games/stories content constraints.
 * Run with: node scripts/validate-kids-content.mjs
 * Exits 0 on pass, non-zero on any failure. Prints detailed report to stdout.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'src/modules/kids/content');
const TYPES_FILE = path.join(ROOT, 'src/modules/kids/types.ts');
const HOLIDAY_ACTIVITIES_FILE = path.join(ROOT, 'src/features/holiday-book/data/activities.ts');

const BANNED_DIALECT = ['برشا', 'باش', 'شنوة', 'علاش', 'كيفاش', 'تنجم', 'ماكش', 'موش', 'برشة', 'ياسر', 'باهي', 'توا'];

const STORY_WORD_RANGES = {
  1: [120, 180], 2: [120, 180], 3: [120, 180],
  4: [180, 260], 5: [180, 260], 6: [180, 260],
};

const LEVELS = [1, 2, 3, 4, 5, 6];

let errors = [];
let warnings = [];

function logError(ctx, msg) {
  errors.push(`[ERROR] ${ctx}: ${msg}`);
}

function logWarn(ctx, msg) {
  warnings.push(`[WARN] ${ctx}: ${msg}`);
}

function readFileSafe(p) {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return null;
  }
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// String-aware bracket-balanced scanner: from startIdx (pointing at '['), returns
// the index of the matching ']' or -1. Skips bracket chars inside string literals
// and honors backslash escapes so content text can never unbalance the scan.
function findMatchingBracket(text, startIdx) {
  let depth = 0;
  let inString = false;
  let stringChar = '';
  let i = startIdx;
  while (i < text.length) {
    const ch = text[i];
    if (inString) {
      if (ch === '\\') { i += 2; continue; }
      if (ch === stringChar) inString = false;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      inString = true;
      stringChar = ch;
    } else if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

// Find key index supporting both unquoted (`key:`) and quoted (`"key":` / `'key':`) keys.
function findKeyColonIndex(objText, key) {
  const re = new RegExp(`(?:^|[,{\\s])(?:"${key}"|'${key}'|${key})\\s*:`);
  const m = re.exec(objText);
  if (!m) return -1;
  return m.index + m[0].lastIndexOf(':');
}

// Extract the full array literal for a top-level key in an object's text.
// key is an ASCII key name (e.g. 'questions', 'options').
function extractArrayByKey(objText, key) {
  const colonIdx = findKeyColonIndex(objText, key);
  if (colonIdx < 0) return null;
  const bracketStart = objText.indexOf('[', colonIdx + 1);
  if (bracketStart < 0) return null;
  const bracketEnd = findMatchingBracket(objText, bracketStart);
  if (bracketEnd < 0) return null;
  return objText.slice(bracketStart, bracketEnd + 1);
}

// Extract the string value for a top-level key (single/double/backtick quoted).
// Returns null when the key or a string value is not found.
function extractStringByKey(objText, key) {
  const colonIdx = findKeyColonIndex(objText, key);
  if (colonIdx < 0) return null;
  let i = colonIdx + 1; // just past the ':'
  while (i < objText.length && /\s/.test(objText[i])) i++;
  const open = objText[i];
  if (open !== '"' && open !== "'" && open !== '`') return null;
  let out = '';
  i++;
  while (i < objText.length) {
    const ch = objText[i];
    if (ch === '\\') { out += ch + (objText[i + 1] || ''); i += 2; continue; }
    if (ch === open) break;
    out += ch;
    i++;
  }
  return out;
}

// Split an array-literal string into its top-level '{'...'}' element texts.
function splitTopLevelObjects(arrText) {
  const objs = [];
  let inString = false;
  let stringChar = '';
  let depth = 0;
  let start = -1;
  let i = 0;
  while (i < arrText.length) {
    const ch = arrText[i];
    if (inString) {
      if (ch === '\\') { i += 2; continue; }
      if (ch === stringChar) inString = false;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      inString = true;
      stringChar = ch;
    } else if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start >= 0) {
        objs.push(arrText.slice(start, i + 1));
        start = -1;
      }
    }
    i++;
  }
  return objs;
}

// Parse a flat array of string literals (e.g. options: ['a', 'b', 'c']) into JS strings.
function parseStringArray(arrText) {
  const out = [];
  let inString = false;
  let stringChar = '';
  let cur = '';
  let i = 0;
  while (i < arrText.length) {
    const ch = arrText[i];
    if (inString) {
      if (ch === '\\') { cur += ch + (arrText[i + 1] || ''); i += 2; continue; }
      if (ch === stringChar) { out.push(cur); cur = ''; inString = false; i++; continue; }
      cur += ch;
      i++;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      inString = true;
      stringChar = ch;
      i++;
    } else {
      i++;
    }
  }
  if (cur.length > 0) out.push(cur); // tolerate a final unterminated literal
  return out;
}

function checkBannedWords(text, ctx) {
  for (const w of BANNED_DIALECT) {
    const idx = text.indexOf(w);
    if (idx >= 0) {
      // Show a bit of context
      const start = Math.max(0, idx - 20);
      const end = Math.min(text.length, idx + w.length + 20);
      logError(ctx, `بanned dialect word "${w}" found near: "...${text.slice(start, end)}..."`);
    }
  }
}

// Evaluate simple numeric / fraction / binary arithmetic option strings (e.g. "1/2", "2/4", "2 + 5", "5 + 2").
// Returns a normalized numeric string (6 decimals) or null if the option is not a pure numeric expression.
function evaluateMathOptionValue(opt) {
  const s = opt.trim().replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (/^-?\d+(?:\.\d+)?$/.test(s)) {
    return Number(s).toFixed(6);
  }
  const fracMatch = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (fracMatch) {
    const denom = Number(fracMatch[2]);
    if (denom !== 0) return (Number(fracMatch[1]) / denom).toFixed(6);
  }
  const binMatch = s.match(/^(-?\d+(?:\.\d+)?)\s*([+\-*])\s*(-?\d+(?:\.\d+)?)$/);
  if (binMatch) {
    const a = Number(binMatch[1]);
    const op = binMatch[2];
    const b = Number(binMatch[3]);
    const val = op === '+' ? a + b : op === '-' ? a - b : a * b;
    return val.toFixed(6);
  }
  return null;
}

function checkEquivalentMathOptions(options, ctx) {
  const seen = new Map();
  for (const opt of options) {
    const val = evaluateMathOptionValue(opt);
    if (val === null) continue;
    if (seen.has(val)) {
      logError(ctx, `Mathematically equivalent options: "${seen.get(val)}" and "${opt}" both equal ${Number(val)}`);
    } else {
      seen.set(val, opt);
    }
  }
}

// Extract each top-level object literal from `export const <prefix>: ... = [ ... ];`
// String-aware: finds the array's opening '[' after the export marker, balances to
// the matching ']' (ignoring brackets inside string literals), then splits the
// balanced array into its top-level '{'...'}' elements.
function extractObjects(content, exportPrefix) {
  const marker = `export const ${exportPrefix}`;
  const mIdx = content.indexOf(marker);
  if (mIdx < 0) return [];
  // Find the '=' assignment, then the array's opening '[' AFTER it. This skips
  // the type-annotation bracket in `: KidsGame[]` / `: KidsStory[]`.
  const eqIdx = content.indexOf('=', mIdx);
  if (eqIdx < 0) return [];
  const bracketStart = content.indexOf('[', eqIdx);
  if (bracketStart < 0) return [];
  const bracketEnd = findMatchingBracket(content, bracketStart);
  if (bracketEnd < 0) return [];
  const arrText = content.slice(bracketStart, bracketEnd + 1);
  return splitTopLevelObjects(arrText).map((objText, idx) => ({ text: objText, idx }));
}

function parseGameObject(text) {
  // Parse a KidsGame object from its text representation
  const game = { id: '', level: 0, title: '', skill: '', questions: [] };

  const idStr = extractStringByKey(text, 'id');
  if (idStr) game.id = idStr;

  const levelMatch = text.match(/level\s*:\s*(\d+)/);
  if (levelMatch) game.level = Number(levelMatch[1]);

  const titleStr = extractStringByKey(text, 'title');
  if (titleStr) game.title = titleStr;

  const skillStr = extractStringByKey(text, 'skill');
  if (skillStr) game.skill = skillStr;

  // questions array (string-aware, full balanced array)
  const qText = extractArrayByKey(text, 'questions');
  if (qText) {
    game.questions = parseQuestionsArray(qText, game.id);
  }

  return game;
}

function parseQuestionsArray(arrText) {
  // arrText is the full balanced `questions: [...]` literal. Split it into its
  // top-level question object literals and parse each.
  return splitTopLevelObjects(arrText).map(qText => parseQuestionObject(qText));
}

function parseQuestionObject(text) {
  const q = { id: '', prompt: '', options: [], correctIndex: -1, explanation: '' };

  const idStr = extractStringByKey(text, 'id');
  if (idStr) q.id = idStr;

  const promptStr = extractStringByKey(text, 'prompt');
  if (promptStr) q.prompt = promptStr;

  const optText = extractArrayByKey(text, 'options');
  if (optText) {
    q.options = parseStringArray(optText);
  }

  const correctMatch = text.match(/correctIndex\s*:\s*(\d+)/);
  if (correctMatch) q.correctIndex = Number(correctMatch[1]);

  const explStr = extractStringByKey(text, 'explanation');
  if (explStr) q.explanation = explStr;

  return q;
}

function parseStoryObject(text) {
  const story = { id: '', level: 0, title: '', theme: '', text: '', questions: [] };

  const idStr = extractStringByKey(text, 'id');
  if (idStr) story.id = idStr;

  const levelMatch = text.match(/level\s*:\s*(\d+)/);
  if (levelMatch) story.level = Number(levelMatch[1]);

  const titleStr = extractStringByKey(text, 'title');
  if (titleStr) story.title = titleStr;

  const themeStr = extractStringByKey(text, 'theme');
  if (themeStr) story.theme = themeStr;

  const textStr = extractStringByKey(text, 'text');
  if (textStr) story.text = textStr;

  const qText = extractArrayByKey(text, 'questions');
  if (qText) {
    story.questions = parseQuestionsArray(qText);
  }

  return story;
}

function validateGame(game, level) {
  const ctx = `Game ${game.id} (level ${level})`;

  if (!game.id) logError(ctx, 'Missing id');
  if (game.level !== level) logError(ctx, `level field (${game.level}) doesn't match file level (${level})`);
  if (!game.title) logError(ctx, 'Missing title');
  if (!game.skill) logError(ctx, 'Missing skill');

  if (!game.questions || game.questions.length === 0) {
    logError(ctx, 'No questions array');
    return;
  }

  if (game.questions.length !== 5) {
    logError(ctx, `Expected exactly 5 questions, got ${game.questions.length}`);
  }

  const seenQIds = new Set();
  for (let i = 0; i < game.questions.length; i++) {
    const q = game.questions[i];
    const qctx = `${ctx} > Question ${i + 1} (${q.id || 'no-id'})`;

    if (!q.id) logError(qctx, 'Missing id');
    else if (seenQIds.has(q.id)) logError(qctx, `Duplicate question id: ${q.id}`);
    else seenQIds.add(q.id);

    if (!q.prompt || !q.prompt.trim()) logError(qctx, 'Empty prompt');
    if (!q.options || q.options.length === 0) logError(qctx, 'No options');
    else {
      if (q.options.length < 3 || q.options.length > 4) {
        logError(qctx, `Options count must be 3 or 4, got ${q.options.length}`);
      }
      for (let oi = 0; oi < q.options.length; oi++) {
        if (!q.options[oi] || !q.options[oi].trim()) {
          logError(qctx, `Option ${oi} is empty`);
        }
      }
      // Check duplicate options within question
      const optSet = new Set(q.options.map(o => o.trim()));
      if (optSet.size !== q.options.length) {
        logError(qctx, 'Duplicate options within question');
      }
      checkEquivalentMathOptions(q.options, qctx);
    }
    if (q.correctIndex < 0 || (q.options && q.correctIndex >= q.options.length)) {
      logError(qctx, `correctIndex ${q.correctIndex} out of range for ${q.options?.length || 0} options`);
    }
    if (!q.explanation || !q.explanation.trim()) {
      logError(qctx, 'Missing or empty explanation');
    }
    checkBannedWords(q.prompt + ' ' + q.options.join(' ') + ' ' + q.explanation, qctx);
  }
}

function validateStory(story, level) {
  const ctx = `Story ${story.id} (level ${level})`;

  if (!story.id) logError(ctx, 'Missing id');
  if (story.level !== level) logError(ctx, `level field (${story.level}) doesn't match file level (${level})`);
  if (!story.title) logError(ctx, 'Missing title');
  if (!story.theme) logError(ctx, 'Missing theme');
  if (!story.text || !story.text.trim()) {
    logError(ctx, 'Empty story text');
  } else {
    const wc = countWords(story.text);
    const [minW, maxW] = STORY_WORD_RANGES[level] || [0, 0];
    if (wc < minW || wc > maxW) {
      logError(ctx, `Story word count ${wc} not in required range [${minW}, ${maxW}]`);
    } else {
      console.log(`  ✓ Story word count: ${wc} (range ${minW}-${maxW})`);
    }
    checkBannedWords(story.text, ctx);
  }

  if (!story.questions || story.questions.length === 0) {
    logError(ctx, 'No questions array');
    return;
  }

  if (story.questions.length !== 5) {
    logError(ctx, `Expected exactly 5 story questions, got ${story.questions.length}`);
  }

  const seenQIds = new Set();
  for (let i = 0; i < story.questions.length; i++) {
    const q = story.questions[i];
    const qctx = `${ctx} > Question ${i + 1} (${q.id || 'no-id'})`;

    if (!q.id) logError(qctx, 'Missing id');
    else if (seenQIds.has(q.id)) logError(qctx, `Duplicate question id: ${q.id}`);
    else seenQIds.add(q.id);

    if (!q.prompt || !q.prompt.trim()) logError(qctx, 'Empty prompt');
    if (!q.options || q.options.length === 0) logError(qctx, 'No options');
    else {
      if (q.options.length < 3 || q.options.length > 4) {
        logError(qctx, `Options count must be 3 or 4, got ${q.options.length}`);
      }
      for (let oi = 0; oi < q.options.length; oi++) {
        if (!q.options[oi] || !q.options[oi].trim()) {
          logError(qctx, `Option ${oi} is empty`);
        }
      }
      const optSet = new Set(q.options.map(o => o.trim()));
      if (optSet.size !== q.options.length) {
        logError(qctx, 'Duplicate options within question');
      }
      checkEquivalentMathOptions(q.options, qctx);
    }
    if (q.correctIndex < 0 || (q.options && q.correctIndex >= q.options.length)) {
      logError(qctx, `correctIndex ${q.correctIndex} out of range for ${q.options?.length || 0} options`);
    }
    if (!q.explanation || !q.explanation.trim()) {
      logError(qctx, 'Missing or empty explanation');
    }
    checkBannedWords(q.prompt + ' ' + q.options.join(' ') + ' ' + q.explanation, qctx);
  }
}

async function main() {
  console.log('=== Phase 2D Content Validation ===\n');

  // Check Types file exists
  if (!fs.existsSync(TYPES_FILE)) {
    logError('types.ts', 'Types file not found at ' + TYPES_FILE);
  }

  // Check content directory
  if (!fs.existsSync(CONTENT_DIR)) {
    logError('content dir', `Content directory not found: ${CONTENT_DIR}`);
  }

  // Validate each level file
  let totalGames = 0;
  let totalStories = 0;
  let totalGameQuestions = 0;
  let totalStoryQuestions = 0;
  const allGameIds = new Set();
  const allGameQuestionIds = new Set();
  const allStoryIds = new Set();

  for (const level of LEVELS) {
    const filePath = path.join(CONTENT_DIR, `level${level}.ts`);
    console.log(`\n--- Checking level ${level} ---`);

    const content = readFileSafe(filePath);
    if (!content) {
      logError(`level${level}.ts`, 'File not found or unreadable');
      continue;
    }

    // Check for required imports
    if (!content.includes("import type { KidsGame, KidsStory } from '../types'")) {
      logWarn(`level${level}.ts`, "Missing expected import: import type { KidsGame, KidsStory } from '../types'");
    }

    // Extract games
    const gameObjs = extractObjects(content, `LEVEL_${level}_GAMES`);
    console.log(`  Found ${gameObjs.length} game object(s)`);

    const games = gameObjs.map((obj, idx) => parseGameObject(obj.text, `g-l${level}-${idx + 1}`));
    for (const game of games) {
      validateGame(game, level);
      totalGames++;
      totalGameQuestions += game.questions.length;
      for (const question of game.questions) {
        if (question.id) {
          if (allGameQuestionIds.has(question.id)) logError(`level${level}.ts`, `Duplicate game question id across catalogue: ${question.id}`);
          allGameQuestionIds.add(question.id);
        }
      }
      if (game.id) {
        if (allGameIds.has(game.id)) logError(`level${level}.ts`, `Duplicate game id across levels: ${game.id}`);
        allGameIds.add(game.id);
      }
    }

    // Extract stories
    const storyObjs = extractObjects(content, `LEVEL_${level}_STORIES`);
    console.log(`  Found ${storyObjs.length} story object(s)`);

    const stories = storyObjs.map((obj, idx) => parseStoryObject(obj.text, `s-l${level}-${idx + 1}`));
    for (const story of stories) {
      validateStory(story, level);
      totalStories++;
      totalStoryQuestions += story.questions.length;
      if (story.id) {
        if (allStoryIds.has(story.id)) logError(`level${level}.ts`, `Duplicate story id across levels: ${story.id}`);
        allStoryIds.add(story.id);
      }
    }
  }

  // Generated grade-3 reflection pilot: keep it separately bundled from the
  // historic catalog while checking IDs against all existing games/questions.
  console.log('\n--- Checking grade-3 reflection pilot ---');
  const reflectionModule = await import('../src/modules/kids/games/reflectionGames.ts');
  const reflectionGames = reflectionModule.generateReflectionPilotGames(0x3a2026);
  const reflectionIssues = reflectionModule.validateReflectionPilotGames(reflectionGames);
  for (const issue of reflectionIssues) logError('reflection pilot', issue);
  for (const game of reflectionGames) {
    if (allGameIds.has(game.id)) logError('reflection pilot', `Duplicate game id across catalogue: ${game.id}`);
    allGameIds.add(game.id);
    for (const question of game.questions) {
      if (allGameQuestionIds.has(question.id)) logError('reflection pilot', `Duplicate question id across catalogue: ${question.id}`);
      allGameQuestionIds.add(question.id);
    }
  }
  const generatedQuestionCount = reflectionGames.reduce((total, game) => total + game.questions.length, 0);
  console.log(`  Generated ${reflectionGames.length} pilot games and ${generatedQuestionCount} pilot questions (five games per type)`);

  // Validate Holiday Book activities (regression checks for comparison display & MCQ integrity)
  let totalHolidayActivities = 0;
  console.log('\n--- Checking Holiday Book activities ---');
  const hbContent = readFileSafe(HOLIDAY_ACTIVITIES_FILE);
  if (!hbContent) {
    logError('activities.ts', 'Holiday Book activities file not found: ' + HOLIDAY_ACTIVITIES_FILE);
  } else {
    const hbObjs = extractObjects(hbContent, 'HOLIDAY_ACTIVITIES');
    totalHolidayActivities = hbObjs.length;
    console.log(`  Found ${hbObjs.length} holiday book activity object(s)`);
    const seenHbIds = new Set();
    for (const { text } of hbObjs) {
      const idStr = extractStringByKey(text, 'id');
      const idNumMatch = text.match(/\bid\s*:\s*(\d+)/);
      const id = idStr || (idNumMatch ? idNumMatch[1] : 'unknown');
      const ctx = `HolidayBook #${id}`;
      if (id === 'unknown') logError(ctx, 'Missing holiday book activity id');
      else if (seenHbIds.has(id)) logError(ctx, `Duplicate holiday book id: ${id}`);
      else seenHbIds.add(id);

      const question = extractStringByKey(text, 'question') || '';
      const choicesArrText = extractArrayByKey(text, 'choices');
      const correctAnswerStr = extractStringByKey(text, 'correctAnswer');
      const correctIdxMatch = text.match(/(?:"correctIndex"|'correctIndex'|correctIndex)\s*:\s*(\d+)/);
      const visualText = (() => {
        const vColon = findKeyColonIndex(text, 'visual');
        if (vColon < 0) return '';
        return extractStringByKey(text.slice(vColon + 1), 'text') || '';
      })();

      if (choicesArrText) {
        const choices = parseStringArray(choicesArrText);
        if (choices.length < 2) {
          logError(ctx, `Expected at least 2 choices, got ${choices.length}`);
        }
        const optSet = new Set(choices.map(c => c.trim()));
        if (optSet.size !== choices.length) {
          logError(ctx, 'Duplicate choices within holiday book activity');
        }
        checkEquivalentMathOptions(choices, ctx);

        if (correctAnswerStr !== null) {
          const matches = choices.filter(c => c.trim() === correctAnswerStr.trim()).length;
          if (matches !== 1) {
            logError(ctx, `correctAnswer "${correctAnswerStr}" must match exactly 1 choice (matched ${matches})`);
          }
          if (correctIdxMatch) {
            const cIdx = Number(correctIdxMatch[1]);
            if (cIdx < 0 || cIdx >= choices.length) {
              logError(ctx, `correctIndex ${cIdx} out of range for ${choices.length} choices`);
            } else if (choices[cIdx].trim() !== correctAnswerStr.trim()) {
              logError(ctx, `choices[${cIdx}] ("${choices[cIdx]}") !== correctAnswer ("${correctAnswerStr}")`);
            }
          }
        }

        // Comparison questions (choices include '>' and '<') must display both operands on screen
        const isComparison = choices.includes('>') && choices.includes('<');
        if (isComparison) {
          const displayedNumbers = `${question} ${visualText}`.match(/\d+/g) || [];
          if (displayedNumbers.length < 2) {
            logError(ctx, `Comparison question must display both numbers in question or visual.text (found ${displayedNumbers.length})`);
          }
        }
      }
    }
  }

  console.log('\n=== Summary ===');
  console.log(`Total games validated: ${totalGames} (expected ≥18 = 3 per level × 6)`);
  console.log(`Total stories validated: ${totalStories} (expected 6 = 1 per level × 6)`);
  console.log(`Total game questions: ${totalGameQuestions} (expected 90 = 5 × 18) | Total story questions: ${totalStoryQuestions} (expected 30 = 5 × 6)`);
  console.log(`Reflection pilot: ${reflectionGames.length} games / ${generatedQuestionCount} questions (additional generated set; historic catalog preserved)`);
  console.log(`Total holiday book activities validated: ${totalHolidayActivities}`);

  if (errors.length > 0) {
    console.log('\n❌ VALIDATION FAILED — Errors:');
    for (const e of errors) console.log('  ' + e);
  } else {
    console.log('\n✅ All content checks passed.');
  }

  if (warnings.length > 0) {
    console.log('\n⚠️ Warnings:');
    for (const w of warnings) console.log('  ' + w);
  }

  process.exit(errors.length > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(2);
});
