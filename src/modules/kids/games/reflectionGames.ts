import type { KidsGame } from '../types';

export type ReflectionGameType = 'sequence' | 'mental' | 'ordering';
export type ReflectionLocale = 'ar' | 'fr';
export type ReflectionDifficulty = 1 | 2 | 3;
export type OrderingDirection = 'ascending' | 'descending';

export type ReflectionData =
  | { kind: 'sequence'; termes: number[] }
  | { kind: 'mental'; operation: 'addition' | 'double' | 'difference'; operands: number[]; unite?: 'dinar' | 'millime' }
  | { kind: 'ordering'; items: Array<{ etiquette: string; valeur: number }>; direction: OrderingDirection };

export interface ReflectionQuestion {
  id: string;
  niveau: 3;
  type: ReflectionGameType;
  difficulte: ReflectionDifficulty;
  consigne_ar: string;
  consigne_fr: string;
  donnees: ReflectionData;
  options: string[];
  reponse_index: number;
  explication_ar: string;
  explication_fr: string;
  competence: string;
  source: string;
  regle_test?: { type: 'progression_arithmetique'; pas: number };
}

export interface ReflectionGame {
  id: string;
  niveau: 3;
  type: ReflectionGameType;
  difficulte: ReflectionDifficulty;
  titre_ar: string;
  titre_fr: string;
  questions: ReflectionQuestion[];
}

const MAX_GRADE_3_NUMBER = 9_999;
const QUESTION_COUNT = 5;
const GAMES_PER_TYPE = 5;
const REGULAR_COUNTING_STEPS = [2, 5, 10] as const;
const SOURCE_NUMBERS =
  'Programme officiel du 2e degré, p. 8 (contenus), p. 17 (attendus de fin de 3e année), copie scannée Tuniclass non recoupée avec le Ministère.';
const SOURCE_MENTAL =
  'Programme officiel du 2e degré, p. 11, colonne année 3, copie scannée Tuniclass non recoupée avec le Ministère.';

const GAME_COPY: Record<ReflectionGameType, {
  titleAr: string;
  titleFr: string;
  skillAr: string;
  skillFr: string;
  instructionAr: string;
  instructionFr: string;
}> = {
  sequence: {
    titleAr: 'سِلْسِلَةٌ عَدَدِيَّةٌ',
    titleFr: 'Suite numérique',
    skillAr: 'عَدٌّ تَصَاعُدِيٌّ بِخُطْوَاتٍ مُنْتَظِمَةٍ',
    skillFr: 'Comptage en avant par pas réguliers',
    instructionAr: 'عُدَّ تَصَاعُدِيًّا، ثُمَّ اِخْتَرِ الْعَدَدَ التَّالِيَ:',
    instructionFr: 'Compte en avançant régulièrement, puis choisis le nombre suivant :',
  },
  mental: {
    titleAr: 'حِسَابٌ ذِهْنِيٌّ',
    titleFr: 'Calcul mental',
    skillAr: 'حِسَابٌ ذِهْنِيٌّ',
    skillFr: 'Calcul mental',
    instructionAr: 'اِحْسِبْ ذِهْنِيًّا، ثُمَّ اِخْتَرِ النَّاتِجَ:',
    instructionFr: 'Calcule mentalement, puis choisis le résultat :',
  },
  ordering: {
    titleAr: 'تَرْتِيبُ الْأَعْدَادِ',
    titleFr: 'Classement et ordre',
    skillAr: 'قِرَاءَةُ الْأَعْدَادِ وَمُقَارَنَتُهَا وَتَرْتِيبُهَا',
    skillFr: 'Lecture, comparaison et ordre des nombres',
    instructionAr: 'رَتِّبِ الْبِطَاقَاتِ تَصَاعُدِيًّا مِنَ الْأَصْغَرِ إِلَى الْأَكْبَرِ:',
    instructionFr: 'Classe les cartes dans l’ordre croissant, du plus petit au plus grand :',
  },
};

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function randomSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const value = new Uint32Array(1);
    crypto.getRandomValues(value);
    return value[0];
  }
  return Date.now() >>> 0;
}

function integer(random: () => number, min: number, max: number): number {
  if (max < min) throw new Error(`Invalid inclusive range: ${min}..${max}`);
  return min + Math.floor(random() * (max - min + 1));
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = integer(random, 0, index);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function makeOptions(answer: string, distractors: string[], random: () => number): { options: string[]; answerIndex: number } {
  const choices = [answer, ...distractors];
  if (choices.length !== 4 || new Set(choices).size !== choices.length) {
    throw new Error('Generator produced non-unique multiple-choice options.');
  }
  const options = shuffled(choices, random);
  return { options, answerIndex: options.indexOf(answer) };
}

function sequenceQuestion(
  gameId: string,
  questionIndex: number,
  difficulty: ReflectionDifficulty,
  random: () => number,
): ReflectionQuestion {
  const step = REGULAR_COUNTING_STEPS[integer(random, 0, REGULAR_COUNTING_STEPS.length - 1)];
  const start = integer(random, 0, MAX_GRADE_3_NUMBER - 7 * step);
  const terms = [0, 1, 2, 3].map((offset) => start + offset * step);
  const answer = start + 4 * step;
  const { options, answerIndex } = makeOptions(
    String(answer),
    [answer + step, answer + 2 * step, answer + 3 * step].map(String),
    random,
  );

  return {
    id: `${gameId}-q${questionIndex + 1}`,
    niveau: 3,
    type: 'sequence',
    difficulte: difficulty,
    consigne_ar: GAME_COPY.sequence.instructionAr,
    consigne_fr: GAME_COPY.sequence.instructionFr,
    donnees: { kind: 'sequence', termes: terms },
    options,
    reponse_index: answerIndex,
    explication_ar: `الْعَدَدُ التَّالِي هُوَ ${answer}، لِأَنَّنَا نُضِيفُ ${step} فِي كُلِّ مَرَّةٍ.`,
    explication_fr: `Le nombre suivant est ${answer}, car on ajoute ${step} à chaque fois.`,
    competence: 'Comptage en avant par pas réguliers, 3e année.',
    source: SOURCE_MENTAL,
    regle_test: { type: 'progression_arithmetique', pas: step },
  };
}

function mentalOperands(
  difficulty: ReflectionDifficulty,
  operation: 'addition' | 'double' | 'difference',
  random: () => number,
): { operands: number[]; answer: number; competency: string } {
  if (operation === 'addition') {
    const left = integer(random, 1, 19);
    const right = integer(random, 1, 19);
    return {
      operands: [left, right],
      answer: left + right,
      competency: 'Addition mentale de deux nombres strictement inférieurs à 20, 3e année.',
    };
  }

  if (operation === 'double') {
    const unitByDifficulty: Record<ReflectionDifficulty, number> = { 1: 10, 2: 100, 3: 1_000 };
    const unit = unitByDifficulty[difficulty];
    const maxMultiplier = Math.floor(MAX_GRADE_3_NUMBER / (2 * unit));
    const base = integer(random, 1, maxMultiplier) * unit;
    return {
      operands: [base],
      answer: base * 2,
      competency: 'Doublement mental d’un nombre rond, 3e année.',
    };
  }

  let left = integer(random, 10, 99);
  let right = integer(random, 1, 9);
  while (left === right * 2) {
    left = integer(random, 10, 99);
    right = integer(random, 1, 9);
  }
  return {
    operands: [left, right],
    answer: left - right,
    competency: 'Différence mentale entre un nombre à deux chiffres et un nombre à un chiffre, 3e année.',
  };
}

function mentalQuestion(
  gameId: string,
  questionIndex: number,
  difficulty: ReflectionDifficulty,
  operation: 'addition' | 'double' | 'difference',
  random: () => number,
): ReflectionQuestion {
  const { operands, answer, competency } = mentalOperands(difficulty, operation, random);
  const unit = operation === 'addition'
    ? ((questionIndex + Number(gameId.slice(-1))) % 2 === 0 ? 'dinar' : 'millime')
    : undefined;
  const arabicUnit = unit ? arabicMentalUnit(answer, unit) : '';
  const spread = difficulty * 2 + 2;
  const distractors = new Set<number>();
  while (distractors.size < 3) {
    const offset = integer(random, 1, spread);
    const candidate = random() < 0.5 ? answer - offset : answer + offset;
    if (candidate >= 0 && candidate <= MAX_GRADE_3_NUMBER && candidate !== answer) distractors.add(candidate);
  }
  const { options, answerIndex } = makeOptions(String(answer), [...distractors].map(String), random);

  return {
    id: `${gameId}-q${questionIndex + 1}`,
    niveau: 3,
    type: 'mental',
    difficulte: difficulty,
    consigne_ar: GAME_COPY.mental.instructionAr,
    consigne_fr: GAME_COPY.mental.instructionFr,
    donnees: { kind: 'mental', operation, operands, ...(unit ? { unite: unit } : {}) },
    options,
    reponse_index: answerIndex,
    explication_ar: unit
      ? `النَّاتِجُ هُوَ ${answer} ${arabicUnit}.`
      : `النَّاتِجُ هُوَ ${answer}.`,
    explication_fr: unit === 'dinar'
      ? `Le résultat est ${answer} dinars tunisiens.`
      : unit === 'millime'
        ? `Le résultat est ${answer} millimes tunisiens.`
        : `Le résultat est ${answer}.`,
    competence: competency,
    source: SOURCE_MENTAL,
  };
}

function arabicMentalUnit(answer: number, unit: 'dinar' | 'millime'): string {
  if (unit === 'dinar') {
    return answer === 2
      ? 'دِينَارَانِ تُونِسِيَّانِ'
      : answer <= 10
        ? 'دَنَانِيرَ تُونِسِيَّةٍ'
        : 'دِينَارًا تُونِسِيًّا';
  }
  return answer === 2
    ? 'مِلِّيمَانِ تُونِسِيَّانِ'
    : answer <= 10
      ? 'مِلِّيمَاتٍ تُونِسِيَّةٍ'
      : 'مِلِّيمًا تُونِسِيًّا';
}

function orderingQuestion(
  gameId: string,
  questionIndex: number,
  difficulty: ReflectionDifficulty,
  random: () => number,
): ReflectionQuestion {
  const itemCount: Record<ReflectionDifficulty, number> = { 1: 3, 2: 4, 3: 5 };
  const direction: OrderingDirection = questionIndex % 2 === 0 ? 'descending' : 'ascending';
  const separator = direction === 'descending' ? ' > ' : ' < ';
  const instructionAr = direction === 'descending'
    ? 'رَتِّبِ الْبِطَاقَاتِ تَنَازُلِيًّا مِنَ الْأَكْبَرِ إِلَى الْأَصْغَرِ:'
    : GAME_COPY.ordering.instructionAr;
  const instructionFr = direction === 'descending'
    ? 'Classe les cartes dans l’ordre décroissant, du plus grand au plus petit :'
    : GAME_COPY.ordering.instructionFr;
  const labels = ['A', 'B', 'C', 'D', 'E'].slice(0, itemCount[difficulty]);
  const values = new Set<number>();
  while (values.size < labels.length) values.add(integer(random, 0, MAX_GRADE_3_NUMBER));
  const items = shuffled([...values], random).map((valeur, index) => ({ etiquette: labels[index], valeur }));
  const correct = [...items]
    .sort((left, right) => direction === 'descending' ? right.valeur - left.valeur : left.valeur - right.valeur)
    .map((item) => item.etiquette);
  const answer = correct.join(separator);
  const distractors = new Set<string>();
  while (distractors.size < 3) {
    const candidate = shuffled(correct, random).join(separator);
    if (candidate !== answer) distractors.add(candidate);
  }
  const { options, answerIndex } = makeOptions(answer, [...distractors], random);
  return {
    id: `${gameId}-q${questionIndex + 1}`,
    niveau: 3,
    type: 'ordering',
    difficulte: difficulty,
    consigne_ar: instructionAr,
    consigne_fr: instructionFr,
    donnees: { kind: 'ordering', items, direction },
    options,
    reponse_index: answerIndex,
    explication_ar: direction === 'descending'
      ? `التَّرْتِيبُ الصَّحِيحُ مِنَ الْأَكْبَرِ إِلَى الْأَصْغَرِ هُوَ ${answer}.`
      : `التَّرْتِيبُ الصَّحِيحُ مِنَ الْأَصْغَرِ إِلَى الْأَكْبَرِ هُوَ ${answer}.`,
    explication_fr: direction === 'descending'
      ? `L’ordre correct, du plus grand au plus petit, est ${answer}.`
      : `L’ordre correct, du plus petit au plus grand, est ${answer}.`,
    competence: 'Lecture, comparaison et ordre des nombres naturels de 0 à 9 999, 3e année.',
    source: SOURCE_NUMBERS,
  };
}

function makeQuestion(
  type: ReflectionGameType,
  gameId: string,
  questionIndex: number,
  difficulty: ReflectionDifficulty,
  random: () => number,
): ReflectionQuestion {
  if (type === 'sequence') return sequenceQuestion(gameId, questionIndex, difficulty, random);
  if (type === 'ordering') return orderingQuestion(gameId, questionIndex, difficulty, random);
  const operations: Array<'addition' | 'double' | 'difference'> = ['addition', 'double', 'difference'];
  return mentalQuestion(gameId, questionIndex, difficulty, operations[(questionIndex + Number(gameId.slice(-1))) % operations.length], random);
}

export function generateReflectionPilotGames(seed = randomSeed()): ReflectionGame[] {
  const random = makeRandom(seed);
  const games: ReflectionGame[] = [];
  const displayedPrompts = new Set<string>();
  const types: ReflectionGameType[] = ['sequence', 'mental', 'ordering'];

  for (const type of types) {
    for (let gameIndex = 0; gameIndex < GAMES_PER_TYPE; gameIndex += 1) {
      const difficulty = ((gameIndex % 3) + 1) as ReflectionDifficulty;
      const gameId = `reflection-l3-${type}-${gameIndex + 1}`;
      const questions: ReflectionQuestion[] = [];
      for (let questionIndex = 0; questionIndex < QUESTION_COUNT; questionIndex += 1) {
        let question = makeQuestion(type, gameId, questionIndex, difficulty, random);
        let promptKey = JSON.stringify(question.donnees);
        let retries = 0;
        while (displayedPrompts.has(promptKey) && retries < 200) {
          question = makeQuestion(type, gameId, questionIndex, difficulty, random);
          promptKey = JSON.stringify(question.donnees);
          retries += 1;
        }
        if (displayedPrompts.has(promptKey)) throw new Error(`Could not create unique generated question data for ${question.id}.`);
        displayedPrompts.add(promptKey);
        questions.push(question);
      }
      games.push({
        id: gameId,
        niveau: 3,
        type,
        difficulte: difficulty,
        titre_ar: GAME_COPY[type].titleAr,
        titre_fr: GAME_COPY[type].titleFr,
        questions,
      });
    }
  }
  return games;
}

function solveQuestion(question: ReflectionQuestion): string | null {
  if (question.donnees.kind === 'sequence') {
    const terms = question.donnees.termes;
    if (terms.length !== 4) return null;
    const step = terms[1] - terms[0];
    if (step <= 0 || terms.some((value, index) => index > 0 && value - terms[index - 1] !== step)) return null;
    return String(terms[3] + step);
  }
  if (question.donnees.kind === 'mental') {
    const { operation, operands } = question.donnees;
    if (operation === 'addition' && operands.length === 2) return String(operands[0] + operands[1]);
    if (operation === 'double' && operands.length === 1) return String(operands[0] * 2);
    if (operation === 'difference' && operands.length === 2) return String(operands[0] - operands[1]);
    return null;
  }
  if (question.donnees.kind === 'ordering') {
    const { direction } = question.donnees;
    const separator = direction === 'descending' ? ' > ' : ' < ';
    return [...question.donnees.items]
      .sort((left, right) => direction === 'descending' ? right.valeur - left.valeur : left.valeur - right.valeur)
      .map((item) => item.etiquette)
      .join(separator);
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateOneQuestion(
  question: ReflectionQuestion,
  game: ReflectionGame,
  questionIds: Set<string>,
  displayedDataKeys: Set<string>,
): string[] {
  const errors: string[] = [];
  const gameId = typeof game?.id === 'string' ? game.id : 'game-without-id';
  if (!isRecord(question)) return [`${gameId}: question must be an object`];
  const questionId = typeof question.id === 'string' ? question.id : '';
  const context = `${gameId}/${questionId || 'question-without-id'}`;
  if (!question.id) errors.push(`${context}: missing question id`);
  else if (questionIds.has(questionId)) errors.push(`${context}: duplicate question id`);
  else questionIds.add(questionId);
  if (question.niveau !== 3 || question.type !== game.type || question.difficulte !== game.difficulte) {
    errors.push(`${context}: question metadata does not match its grade-3 game`);
  }
  if (!['sequence', 'mental', 'ordering'].includes(String(question.type))) errors.push(`${context}: unknown question type`);
  for (const field of ['consigne_ar', 'consigne_fr', 'competence', 'source', 'explication_ar', 'explication_fr'] as const) {
    if (typeof question[field] !== 'string' || !question[field].trim()) errors.push(`${context}: missing ${field}`);
  }
  if (!Array.isArray(question.options) || question.options.length !== 4 || question.options.some((option) => typeof option !== 'string' || !option.trim())) {
    errors.push(`${context}: expected four non-empty options`);
    return errors;
  }
  if (!Number.isInteger(question.reponse_index) || question.reponse_index < 0 || question.reponse_index >= question.options.length) {
    errors.push(`${context}: reponse_index is out of range`);
    return errors;
  }
  if (new Set(question.options).size !== question.options.length) errors.push(`${context}: duplicate or equivalent options`);
  if (!isRecord(question.donnees)) {
    errors.push(`${context}: missing displayed data`);
    return errors;
  }
  const data = question.donnees;
  const kind = data.kind;
  if (kind !== question.type) errors.push(`${context}: question type does not match displayed-data kind`);
  if (kind === 'sequence' && !Array.isArray(data.termes)) {
    errors.push(`${context}: sequence terms must be an array`);
    return errors;
  }
  if (kind === 'mental' && !Array.isArray(data.operands)) {
    errors.push(`${context}: mental operands must be an array`);
    return errors;
  }
  if (kind === 'ordering' && !Array.isArray(data.items)) {
    errors.push(`${context}: ordering items must be an array`);
    return errors;
  }
  if (!['sequence', 'mental', 'ordering'].includes(String(kind))) {
    errors.push(`${context}: unknown displayed-data kind`);
    return errors;
  }

  const dataKey = JSON.stringify(data);
  if (displayedDataKeys.has(dataKey)) errors.push(`${context}: duplicate displayed question data`);
  else displayedDataKeys.add(dataKey);

  if (kind === 'sequence') {
    const terms = data.termes as unknown[];
    if (terms.map(String).includes(question.options[question.reponse_index])) {
      errors.push(`${context}: answer appears in displayed data`);
    }
    if (terms.length !== 4 || terms.some((value) => !Number.isInteger(value) || Number(value) < 0 || Number(value) > MAX_GRADE_3_NUMBER)) {
      errors.push(`${context}: sequence terms must be four integers in 0..9999`);
      return errors;
    }
    const differences = terms.slice(1).map((value, index) => Number(value) - Number(terms[index]));
    if (differences[0] <= 0 || differences.some((difference) => difference !== differences[0])) {
      errors.push(`${context}: sequence must be a strictly increasing regular-step count`);
      return errors;
    }
    if (!question.regle_test || question.regle_test.type !== 'progression_arithmetique' || question.regle_test.pas !== differences[0]) {
      errors.push(`${context}: sequence test rule does not match the displayed terms`);
    }
  } else if (kind === 'mental') {
    const operands = data.operands as unknown[];
    if (operands.some((value) => !Number.isInteger(value) || Number(value) < 0 || Number(value) > MAX_GRADE_3_NUMBER)) {
      errors.push(`${context}: mental operands are outside 0..9999`);
      return errors;
    }
    if (!['addition', 'double', 'difference'].includes(String(data.operation))) {
      errors.push(`${context}: unknown mental operation`);
      return errors;
    }
    if (data.unite !== undefined && !['dinar', 'millime'].includes(String(data.unite))) {
      errors.push(`${context}: unknown monetary unit`);
    }
    const operation = data.operation;
    if (operation === 'addition' && (operands.length !== 2 || operands.some((value) => Number(value) >= 20))) {
      errors.push(`${context}: mental addition must use two numbers below 20`);
    }
    if (operation === 'double' && (operands.length !== 1 || Number(operands[0]) % 10 !== 0)) {
      errors.push(`${context}: mental double must use a round number`);
    }
    if (operation === 'difference' && (operands.length !== 2 || Number(operands[0]) < 10 || Number(operands[0]) > 99 || Number(operands[1]) < 1 || Number(operands[1]) > 9)) {
      errors.push(`${context}: mental difference must use a two-digit and a one-digit number`);
    }
    if ((operation === 'addition' && operands.length !== 2) || (operation === 'double' && operands.length !== 1) || (operation === 'difference' && operands.length !== 2)) return errors;
  } else {
    const items = data.items as unknown[];
    if (data.direction !== 'ascending' && data.direction !== 'descending') {
      errors.push(`${context}: ordering direction must be ascending or descending`);
      return errors;
    }
    if (items.length < 3 || items.length > 5) errors.push(`${context}: ordering requires 3 to 5 displayed numbers`);
    if (items.some((item) => !isRecord(item) || typeof item.etiquette !== 'string' || !Number.isInteger(item.valeur))) {
      errors.push(`${context}: ordering cards must have a letter label and an integer value`);
      return errors;
    }
    const validItems = items as Array<{ etiquette: string; valeur: number }>;
    const labels = validItems.map((item) => item.etiquette);
    const values = validItems.map((item) => item.valeur);
    if (new Set(labels).size !== labels.length || labels.some((label) => !['A', 'B', 'C', 'D', 'E'].includes(label))) {
      errors.push(`${context}: ordering data contains duplicate or invalid labels`);
    }
    if (new Set(values).size !== values.length) errors.push(`${context}: ordering data contains duplicate values`);
    if (values.some((value) => value < 0 || value > MAX_GRADE_3_NUMBER)) errors.push(`${context}: ordering numbers are outside 0..9999`);
    const separator = data.direction === 'descending' ? '>' : '<';
    for (const option of question.options) {
      const order = option.split(/\s*[<>]\s*/);
      const symbols = option.match(/[<>]/g) ?? [];
      if (order.length !== labels.length || symbols.length !== labels.length - 1 || symbols.some((symbol) => symbol !== separator)
        || new Set(order).size !== labels.length || order.some((label) => !labels.includes(label))
        || option !== order.join(` ${separator} `)) {
        errors.push(`${context}: ordering option is not a permutation of displayed labels`);
        break;
      }
    }
  }

  const computedAnswer = solveQuestion(question);
  const selectedOption = question.options[question.reponse_index];
  if (computedAnswer === null || selectedOption !== computedAnswer) errors.push(`${context}: answer is inconsistent with displayed data`);
  if (kind !== 'ordering') {
    const numericOptions = question.options.map(Number);
    if (numericOptions.some((value, index) => !Number.isInteger(value) || value < 0 || value > MAX_GRADE_3_NUMBER || String(value) !== question.options[index])) {
      errors.push(`${context}: numeric options must be canonical integers in 0..9999`);
    }
    if (new Set(numericOptions).size !== numericOptions.length) errors.push(`${context}: mathematically equivalent numeric options`);
    const displayedNumbers = kind === 'sequence' ? data.termes as number[] : data.operands as number[];
    if (displayedNumbers.includes(Number(selectedOption))) errors.push(`${context}: answer appears in displayed data`);
  }
  if (computedAnswer !== null) {
    let expectedArabic: string;
    let expectedFrench: string;
    if (kind === 'sequence') {
      const step = (data.termes as number[])[1] - (data.termes as number[])[0];
      expectedArabic = `الْعَدَدُ التَّالِي هُوَ ${computedAnswer}، لِأَنَّنَا نُضِيفُ ${step} فِي كُلِّ مَرَّةٍ.`;
      expectedFrench = `Le nombre suivant est ${computedAnswer}, car on ajoute ${step} à chaque fois.`;
    } else if (kind === 'mental') {
      const unit = data.unite as 'dinar' | 'millime' | undefined;
      expectedArabic = unit ? `النَّاتِجُ هُوَ ${computedAnswer} ${arabicMentalUnit(Number(computedAnswer), unit)}.` : `النَّاتِجُ هُوَ ${computedAnswer}.`;
      expectedFrench = unit === 'dinar'
        ? `Le résultat est ${computedAnswer} dinars tunisiens.`
        : unit === 'millime'
          ? `Le résultat est ${computedAnswer} millimes tunisiens.`
          : `Le résultat est ${computedAnswer}.`;
    } else {
      const descending = data.direction === 'descending';
      const separator = descending ? ' > ' : ' < ';
      const answer = [...data.items as Array<{ etiquette: string; valeur: number }>]
        .sort((left, right) => descending ? right.valeur - left.valeur : left.valeur - right.valeur)
        .map((item) => item.etiquette)
        .join(separator);
      expectedArabic = descending
       ? `التَّرْتِيبُ الصَّحِيحُ مِنَ الْأَكْبَرِ إِلَى الْأَصْغَرِ هُوَ ${answer}.`
       : `التَّرْتِيبُ الصَّحِيحُ مِنَ الْأَصْغَرِ إِلَى الْأَكْبَرِ هُوَ ${answer}.`;
      expectedFrench = descending
        ? `L’ordre correct, du plus grand au plus petit, est ${answer}.`
        : `L’ordre correct, du plus petit au plus grand, est ${answer}.`;
    }
    if (question.explication_ar !== expectedArabic || question.explication_fr !== expectedFrench) {
      errors.push(`${context}: explanation is inconsistent with the displayed question and computed answer`);
    }
  }
  return errors;
}

export function validateReflectionPilotGames(games: ReflectionGame[]): string[] {
  const errors: string[] = [];
  if (!Array.isArray(games) || games.length !== 15) return ['Pilot must contain exactly 15 generated games.'];
  const gameIds = new Set<string>();
  const questionIds = new Set<string>();
  const displayedDataKeys = new Set<string>();
  for (const type of ['sequence', 'mental', 'ordering'] as const) {
    if (games.filter((game) => game?.type === type).length !== GAMES_PER_TYPE) errors.push(`Expected five games of type ${type}.`);
  }
  const descendingOrders = games
    .filter((game) => game?.type === 'ordering')
    .flatMap((game) => Array.isArray(game.questions) ? game.questions : [])
    .filter((question) => question?.donnees?.kind === 'ordering' && question.donnees.direction === 'descending').length;
  if (descendingOrders < 10) errors.push(`Expected at least ten descending ordering questions; found ${descendingOrders}.`);
  for (const game of games) {
    if (!game || typeof game !== 'object') {
      errors.push('Pilot game entries must be objects.');
      continue;
    }
    const gameId = typeof game.id === 'string' ? game.id : '';
    if (!gameId) errors.push('Game is missing id.');
    else if (gameIds.has(gameId)) errors.push(`duplicate game id: ${gameId}`);
    else gameIds.add(gameId);
    if (!['sequence', 'mental', 'ordering'].includes(String(game.type))) errors.push(`${gameId || 'game'}: unknown game type`);
    if (game.niveau !== 3) errors.push(`${game.id}: pilot games must target grade 3.`);
    if (!Number.isInteger(game.difficulte) || game.difficulte < 1 || game.difficulte > 3) errors.push(`${game.id}: difficulty must be 1, 2, or 3.`);
    if (typeof game.titre_ar !== 'string' || !game.titre_ar.trim()) errors.push(`${gameId}: missing Arabic title.`);
    if (typeof game.titre_fr !== 'string' || !game.titre_fr.trim()) errors.push(`${gameId}: missing French title.`);
    if (!Array.isArray(game.questions)) {
      errors.push(`${game.id}: questions must be an array.`);
      continue;
    }
    if (game.questions.length !== QUESTION_COUNT) errors.push(`${game.id}: expected exactly five questions.`);
    for (const question of game.questions) errors.push(...validateOneQuestion(question, game, questionIds, displayedDataKeys));
  }
  return errors;
}

function questionPrompt(question: ReflectionQuestion, locale: ReflectionLocale): string {
  const data = question.donnees;
  if (locale === 'fr') {
    if (data.kind === 'sequence') return `${question.consigne_fr} ${data.termes.join(', ')}, ...`;
    if (data.kind === 'mental') {
      const expression = data.operation === 'addition'
        ? `${data.operands[0]} + ${data.operands[1]} = ?`
        : data.operation === 'double'
          ? `2 × ${data.operands[0]} = ?`
          : `${data.operands[0]} − ${data.operands[1]} = ?`;
      const context = data.unite === 'dinar'
        ? 'En dinars tunisiens : '
        : data.unite === 'millime'
          ? 'En millimes tunisiens : '
          : '';
      return `${question.consigne_fr} ${context}${expression}`;
    }
    return `${question.consigne_fr} ${data.items.map((item) => `${item.etiquette} = ${item.valeur}`).join(', ')}`;
  }

  if (data.kind === 'sequence') return `${question.consigne_ar} \u2066${data.termes.join('، ')}، ...\u2069`;
  if (data.kind === 'mental') {
    const expression = data.operation === 'addition'
      ? `${data.operands[0]} + ${data.operands[1]} = ؟`
      : data.operation === 'double'
        ? `2 × ${data.operands[0]} = ؟`
        : `${data.operands[0]} − ${data.operands[1]} = ؟`;
    const context = data.unite === 'dinar'
      ? ' بِالدِّينَارِ التُّونِسِيِّ:'
      : data.unite === 'millime'
        ? ' بِالْمِلِّيمِ التُّونِسِيِّ:'
        : '';
    return `${question.consigne_ar}${context} \u2066${expression}\u2069`;
  }
  const cards = data.items.map((item) => `${item.etiquette} = ${item.valeur}`).join('، ');
  return `${question.consigne_ar} \u2066${cards}\u2069`;
}

export function adaptPilotGame(game: ReflectionGame, locale: ReflectionLocale = 'ar'): KidsGame {
  const copy = GAME_COPY[game.type];
  return {
    id: game.id,
    level: 3,
    title: locale === 'ar' ? game.titre_ar : game.titre_fr,
    skill: locale === 'ar' ? copy.skillAr : copy.skillFr,
    questions: game.questions.map((question) => ({
      id: question.id,
      prompt: questionPrompt(question, locale),
      options: [...question.options],
      correctIndex: question.reponse_index,
      explanation: locale === 'ar' ? question.explication_ar : question.explication_fr,
    })),
  };
}

export const LEVEL_3_REFLECTION_PILOT = generateReflectionPilotGames(0x3a2026);
const pilotValidationIssues = validateReflectionPilotGames(LEVEL_3_REFLECTION_PILOT);
if (pilotValidationIssues.length > 0) {
  throw new Error(`Invalid bundled grade-3 reflection pilot: ${pilotValidationIssues.join('; ')}`);
}
