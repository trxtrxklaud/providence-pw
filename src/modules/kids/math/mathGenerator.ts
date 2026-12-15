import {
  TUNISIAN_MATH_CURRICULUM,
  type MathDifficulty,
  type MathQuestion,
  type MathQuestionType,
  type TunisianYear,
} from './mathCurriculum';

function secureRandomInt(min: number, max: number): number {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  if (high <= low) return low;
  const range = high - low + 1;

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    const maxUnbiased = Math.floor(0xffffffff / range) * range;
    let val = 0;
    do {
      crypto.getRandomValues(buf);
      val = buf[0];
    } while (val >= maxUnbiased);
    return low + (val % range);
  }

  return low + Math.floor(Math.random() * range);
}

function pickOne<T>(items: ReadonlyArray<T>): T {
  return items[secureRandomInt(0, items.length - 1)];
}

function formatCleanDecimal(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function makeId(year: TunisianYear, difficulty: MathDifficulty): string {
  return `q_${year}_${difficulty}_${secureRandomInt(100000, 999999)}`;
}

// توليد جمع ضمن 99 بلا احتفاظ (السنة 1)
function genNoCarryAdd(maxTotal: number): [number, number] {
  if (maxTotal <= 20) {
    const a = secureRandomInt(1, 10);
    const b = secureRandomInt(1, Math.min(9, maxTotal - a));
    return [a, b];
  }
  const aTens = secureRandomInt(1, 8);
  const bTens = secureRandomInt(0, 9 - aTens);
  const aOnes = secureRandomInt(0, 8);
  const bOnes = secureRandomInt(1, 9 - aOnes);
  return [aTens * 10 + aOnes, bTens * 10 + bOnes];
}

// توليد طرح ضمن 99 بلا استلاف (السنة 1)
function genNoBorrowSub(maxVal: number): [number, number] {
  if (maxVal <= 20) {
    const a = secureRandomInt(4, maxVal);
    const b = secureRandomInt(1, a);
    return [a, b];
  }
  const aTens = secureRandomInt(2, 9);
  const bTens = secureRandomInt(0, aTens);
  const aOnes = secureRandomInt(1, 9);
  const bOnes = secureRandomInt(0, aOnes);
  const a = aTens * 10 + aOnes;
  const b = bTens * 10 + bOnes;
  return a >= b ? [a, b] : [b, a];
}

function compareSymbol(a: number, b: number): '<' | '=' | '>' {
  if (a < b) return '<';
  if (a > b) return '>';
  return '=';
}

function buildYear1(difficulty: MathDifficulty, type: MathQuestionType): MathQuestion {
  const id = makeId(1, difficulty);
  if (type === 'complement') {
    const target = difficulty === 1 ? 10 : pickOne([10, 20]);
    const given = secureRandomInt(1, target - 1);
    const ans = target - given;
    return {
      id,
      year: 1,
      difficulty,
      type: 'complement',
      answerMode: 'number',
      prompt: `ما هو المتمم إلى ${target} للعدد ${given}؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${given} + ${ans} = ${target}`,
    };
  }

  if (type === 'compare') {
    const maxVal = difficulty === 1 ? 20 : 99;
    const a = secureRandomInt(1, maxVal);
    const b = secureRandomInt(1, maxVal);
    const sym = compareSymbol(a, b);
    return {
      id,
      year: 1,
      difficulty,
      type: 'compare',
      answerMode: 'compare',
      prompt: `قارن بين العددين: ${a}  ___  ${b}`,
      expectedAnswer: sym,
      numericAnswer: null,
      explanation: `${a} ${sym} ${b}`,
    };
  }

  if (type === 'missing') {
    const [a, b] = genNoCarryAdd(difficulty === 1 ? 20 : 99);
    const sum = a + b;
    return {
      id,
      year: 1,
      difficulty,
      type: 'missing',
      answerMode: 'number',
      prompt: `${a} + ؟ = ${sum}`,
      expectedAnswer: String(b),
      numericAnswer: b,
      explanation: `${a} + ${b} = ${sum}`,
    };
  }

  // direct: جمع أو طرح بلا احتفاظ
  const isAdd = secureRandomInt(0, 1) === 0;
  if (isAdd) {
    const [a, b] = genNoCarryAdd(difficulty === 1 ? 20 : 99);
    const ans = a + b;
    return {
      id,
      year: 1,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `${a} + ${b} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${a} + ${b} = ${ans}`,
    };
  }

  const [a, b] = genNoBorrowSub(difficulty === 1 ? 20 : 99);
  const ans = a - b;
  return {
    id,
    year: 1,
    difficulty,
    type: 'direct',
    answerMode: 'number',
    prompt: `${a} − ${b} = ؟`,
    expectedAnswer: String(ans),
    numericAnswer: ans,
    explanation: `${a} − ${b} = ${ans}`,
  };
}

function buildYear2(difficulty: MathDifficulty, type: MathQuestionType): MathQuestion {
  const id = makeId(2, difficulty);

  if (type === 'double_half') {
    const isDouble = secureRandomInt(0, 1) === 0;
    if (isDouble) {
      const n = secureRandomInt(3, difficulty === 1 ? 25 : 90);
      const ans = n * 2;
      return {
        id,
        year: 2,
        difficulty,
        type: 'double_half',
        answerMode: 'number',
        prompt: `ما هو ضعف العدد ${n}؟`,
        expectedAnswer: String(ans),
        numericAnswer: ans,
        explanation: `ضعف ${n} هو ${ans}`,
      };
    }
    const half = secureRandomInt(2, difficulty === 1 ? 25 : 80);
    const n = half * 2;
    return {
      id,
      year: 2,
      difficulty,
      type: 'double_half',
      answerMode: 'number',
      prompt: `ما هو نصف العدد ${n}؟`,
      expectedAnswer: String(half),
      numericAnswer: half,
      explanation: `نصف ${n} هو ${half}`,
    };
  }

  if (type === 'complement') {
    const target = difficulty === 1 ? 10 : 100;
    const given = target === 10 ? secureRandomInt(1, 9) : secureRandomInt(1, 9) * 10 + (difficulty === 3 ? secureRandomInt(1, 9) : 0);
    const ans = target - given;
    return {
      id,
      year: 2,
      difficulty,
      type: 'complement',
      answerMode: 'number',
      prompt: `ما هو المتمم إلى ${target} للعدد ${given}؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${given} + ${ans} = ${target}`,
    };
  }

  if (type === 'compare') {
    const maxVal = difficulty === 1 ? 100 : 999;
    const a = secureRandomInt(10, maxVal);
    const b = secureRandomInt(10, maxVal);
    const sym = compareSymbol(a, b);
    return {
      id,
      year: 2,
      difficulty,
      type: 'compare',
      answerMode: 'compare',
      prompt: `قارن بين العددين: ${a}  ___  ${b}`,
      expectedAnswer: sym,
      numericAnswer: null,
      explanation: `${a} ${sym} ${b}`,
    };
  }

  if (type === 'missing') {
    const a = secureRandomInt(10, difficulty === 1 ? 60 : 300);
    const b = secureRandomInt(5, difficulty === 1 ? 39 : 200);
    const sum = a + b;
    return {
      id,
      year: 2,
      difficulty,
      type: 'missing',
      answerMode: 'number',
      prompt: `${a} + ؟ = ${sum}`,
      expectedAnswer: String(b),
      numericAnswer: b,
      explanation: `${a} + ${b} = ${sum}`,
    };
  }

  // direct: جمع/طرح ضمن 100/999 أو جداول 2,3,4,5
  const op = secureRandomInt(0, 2);
  if (op === 2) {
    const table = pickOne(difficulty === 1 ? [2, 5] : [2, 3, 4, 5]);
    const factor = secureRandomInt(1, 10);
    const ans = table * factor;
    return {
      id,
      year: 2,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `${table} × ${factor} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${table} × ${factor} = ${ans}`,
    };
  }

  const maxVal = difficulty === 1 ? 100 : 999;
  if (op === 0) {
    const a = secureRandomInt(10, Math.floor(maxVal / 2));
    const b = secureRandomInt(5, maxVal - a);
    const ans = a + b;
    return {
      id,
      year: 2,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `${a} + ${b} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${a} + ${b} = ${ans}`,
    };
  }

  const a = secureRandomInt(20, maxVal);
  const b = secureRandomInt(5, a);
  const ans = a - b;
  return {
    id,
    year: 2,
    difficulty,
    type: 'direct',
    answerMode: 'number',
    prompt: `${a} − ${b} = ؟`,
    expectedAnswer: String(ans),
    numericAnswer: ans,
    explanation: `${a} − ${b} = ${ans}`,
  };
}

function buildYear3(difficulty: MathDifficulty, type: MathQuestionType): MathQuestion {
  const id = makeId(3, difficulty);

  if (type === 'mul_10_100') {
    const mult = difficulty === 1 ? 10 : pickOne([10, 100]);
    const base = mult === 100 ? secureRandomInt(2, 95) : secureRandomInt(3, 450);
    const ans = base * mult;
    return {
      id,
      year: 3,
      difficulty,
      type: 'mul_10_100',
      answerMode: 'number',
      prompt: `${base} × ${mult} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${base} × ${mult} = ${ans}`,
    };
  }

  if (type === 'double_half') {
    const isDouble = secureRandomInt(0, 1) === 0;
    if (isDouble) {
      const n = secureRandomInt(15, 450);
      const ans = n * 2;
      return {
        id,
        year: 3,
        difficulty,
        type: 'double_half',
        answerMode: 'number',
        prompt: `ما هو ضعف العدد ${n}؟`,
        expectedAnswer: String(ans),
        numericAnswer: ans,
        explanation: `ضعف ${n} هو ${ans}`,
      };
    }
    const half = secureRandomInt(15, 450);
    const n = half * 2;
    return {
      id,
      year: 3,
      difficulty,
      type: 'double_half',
      answerMode: 'number',
      prompt: `ما هو نصف العدد ${n}؟`,
      expectedAnswer: String(half),
      numericAnswer: half,
      explanation: `نصف ${n} هو ${half}`,
    };
  }

  if (type === 'complement') {
    const target = pickOne([100, 1000]);
    const given = target === 100 ? secureRandomInt(11, 89) : secureRandomInt(1, 9) * 100 + secureRandomInt(1, 9) * 10;
    const ans = target - given;
    return {
      id,
      year: 3,
      difficulty,
      type: 'complement',
      answerMode: 'number',
      prompt: `ما هو المتمم إلى ${target} للعدد ${given}؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${given} + ${ans} = ${target}`,
    };
  }

  if (type === 'compare') {
    const a = secureRandomInt(100, 9999);
    const b = secureRandomInt(100, 9999);
    const sym = compareSymbol(a, b);
    return {
      id,
      year: 3,
      difficulty,
      type: 'compare',
      answerMode: 'compare',
      prompt: `قارن بين العددين: ${a}  ___  ${b}`,
      expectedAnswer: sym,
      numericAnswer: null,
      explanation: `${a} ${sym} ${b}`,
    };
  }

  if (type === 'missing') {
    const factor = secureRandomInt(2, 9);
    const missing = secureRandomInt(2, 10);
    const product = factor * missing;
    return {
      id,
      year: 3,
      difficulty,
      type: 'missing',
      answerMode: 'number',
      prompt: `${factor} × ؟ = ${product}`,
      expectedAnswer: String(missing),
      numericAnswer: missing,
      explanation: `${factor} × ${missing} = ${product}`,
    };
  }

  // direct: جداول كاملة أو قسمة بسيطة أو جمع/طرح ضمن 9999
  const op = secureRandomInt(0, 3);
  if (op === 0) {
    const a = secureRandomInt(2, 9);
    const b = secureRandomInt(2, 10);
    const ans = a * b;
    return {
      id,
      year: 3,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `${a} × ${b} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${a} × ${b} = ${ans}`,
    };
  }
  if (op === 1) {
    const divisor = secureRandomInt(2, 9);
    const quotient = secureRandomInt(2, 10);
    const dividend = divisor * quotient;
    return {
      id,
      year: 3,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `${dividend} ÷ ${divisor} = ؟`,
      expectedAnswer: String(quotient),
      numericAnswer: quotient,
      explanation: `${dividend} ÷ ${divisor} = ${quotient}`,
    };
  }
  if (op === 2) {
    const a = secureRandomInt(100, 4500);
    const b = secureRandomInt(50, 4500);
    const ans = a + b;
    return {
      id,
      year: 3,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `${a} + ${b} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${a} + ${b} = ${ans}`,
    };
  }

  const a = secureRandomInt(500, 9500);
  const b = secureRandomInt(50, a);
  const ans = a - b;
  return {
    id,
    year: 3,
    difficulty,
    type: 'direct',
    answerMode: 'number',
    prompt: `${a} − ${b} = ؟`,
    expectedAnswer: String(ans),
    numericAnswer: ans,
    explanation: `${a} − ${b} = ${ans}`,
  };
}

function buildYear4(difficulty: MathDifficulty, type: MathQuestionType): MathQuestion {
  const id = makeId(4, difficulty);

  if (type === 'mul_10_100') {
    const mult = pickOne([10, 100]);
    const base = mult === 100 ? secureRandomInt(12, 950) : secureRandomInt(25, 4500);
    const ans = base * mult;
    return {
      id,
      year: 4,
      difficulty,
      type: 'mul_10_100',
      answerMode: 'number',
      prompt: `${base} × ${mult} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${base} × ${mult} = ${ans}`,
    };
  }

  if (type === 'double_half') {
    const fracChoice = pickOne([2, 3, 4]);
    const q = secureRandomInt(4, 30);
    const n = q * fracChoice;
    const label = fracChoice === 2 ? 'نصف' : fracChoice === 3 ? 'ثلث' : 'ربع';
    return {
      id,
      year: 4,
      difficulty,
      type: 'double_half',
      answerMode: 'number',
      prompt: `ما هو ${label} العدد ${n}؟`,
      expectedAnswer: String(q),
      numericAnswer: q,
      explanation: `${n} ÷ ${fracChoice} = ${q}`,
    };
  }

  if (type === 'complement') {
    const target = pickOne([100, 1000]);
    const given = target === 100 ? secureRandomInt(13, 87) : secureRandomInt(120, 880);
    const ans = target - given;
    return {
      id,
      year: 4,
      difficulty,
      type: 'complement',
      answerMode: 'number',
      prompt: `ما هو المتمم إلى ${target} للعدد ${given}؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${given} + ${ans} = ${target}`,
    };
  }

  if (type === 'compare') {
    if (difficulty >= 2) {
      const a = secureRandomInt(11, 99) / 10;
      const b = secureRandomInt(11, 99) / 10;
      const sym = compareSymbol(a, b);
      return {
        id,
        year: 4,
        difficulty,
        type: 'compare',
        answerMode: 'compare',
        prompt: `قارن بين العددين: ${formatCleanDecimal(a)}  ___  ${formatCleanDecimal(b)}`,
        expectedAnswer: sym,
        numericAnswer: null,
        explanation: `${formatCleanDecimal(a)} ${sym} ${formatCleanDecimal(b)}`,
      };
    }
    const a = secureRandomInt(1000, 95000);
    const b = secureRandomInt(1000, 95000);
    const sym = compareSymbol(a, b);
    return {
      id,
      year: 4,
      difficulty,
      type: 'compare',
      answerMode: 'compare',
      prompt: `قارن بين العددين: ${a}  ___  ${b}`,
      expectedAnswer: sym,
      numericAnswer: null,
      explanation: `${a} ${sym} ${b}`,
    };
  }

  if (type === 'missing') {
    const divisor = secureRandomInt(3, 12);
    const quotient = secureRandomInt(4, 20);
    const dividend = divisor * quotient;
    return {
      id,
      year: 4,
      difficulty,
      type: 'missing',
      answerMode: 'number',
      prompt: `${dividend} ÷ ؟ = ${quotient}`,
      expectedAnswer: String(divisor),
      numericAnswer: divisor,
      explanation: `${dividend} ÷ ${divisor} = ${quotient}`,
    };
  }

  // direct: العمليات الأربع + أعشار بسيطة
  const op = secureRandomInt(0, 3);
  if (op === 3 && difficulty >= 2) {
    const a10 = secureRandomInt(11, 75);
    const b10 = secureRandomInt(5, 45);
    const ans = (a10 + b10) / 10;
    return {
      id,
      year: 4,
      difficulty,
      type: 'direct',
      answerMode: 'decimal',
      prompt: `${formatCleanDecimal(a10 / 10)} + ${formatCleanDecimal(b10 / 10)} = ؟`,
      expectedAnswer: formatCleanDecimal(ans),
      numericAnswer: ans,
      explanation: `${formatCleanDecimal(a10 / 10)} + ${formatCleanDecimal(b10 / 10)} = ${formatCleanDecimal(ans)}`,
    };
  }
  if (op === 0) {
    const a = secureRandomInt(12, 35);
    const b = secureRandomInt(3, 9);
    const ans = a * b;
    return {
      id,
      year: 4,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `${a} × ${b} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${a} × ${b} = ${ans}`,
    };
  }
  if (op === 1) {
    const divisor = secureRandomInt(3, 12);
    const quotient = secureRandomInt(5, 25);
    const dividend = divisor * quotient;
    return {
      id,
      year: 4,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `${dividend} ÷ ${divisor} = ؟`,
      expectedAnswer: String(quotient),
      numericAnswer: quotient,
      explanation: `${dividend} ÷ ${divisor} = ${quotient}`,
    };
  }

  const a = secureRandomInt(1200, 45000);
  const b = secureRandomInt(200, 15000);
  const ans = a + b;
  return {
    id,
    year: 4,
    difficulty,
    type: 'direct',
    answerMode: 'number',
    prompt: `${a} + ${b} = ؟`,
    expectedAnswer: String(ans),
    numericAnswer: ans,
    explanation: `${a} + ${b} = ${ans}`,
  };
}

function buildYear5(difficulty: MathDifficulty, type: MathQuestionType): MathQuestion {
  const id = makeId(5, difficulty);

  if (type === 'mul_10_100') {
    const isMul = secureRandomInt(0, 1) === 0;
    const factor = pickOne([10, 100]);
    if (isMul) {
      const base10 = secureRandomInt(11, 250);
      const base = base10 / 10;
      const ans = Math.round(base * factor * 100) / 100;
      return {
        id,
        year: 5,
        difficulty,
        type: 'mul_10_100',
        answerMode: Number.isInteger(ans) ? 'number' : 'decimal',
        prompt: `${formatCleanDecimal(base)} × ${factor} = ؟`,
        expectedAnswer: formatCleanDecimal(ans),
        numericAnswer: ans,
        explanation: `${formatCleanDecimal(base)} × ${factor} = ${formatCleanDecimal(ans)}`,
      };
    }
    const dividend = factor === 10 ? secureRandomInt(15, 950) : secureRandomInt(120, 9500);
    const ans = Math.round((dividend / factor) * 100) / 100;
    return {
      id,
      year: 5,
      difficulty,
      type: 'mul_10_100',
      answerMode: Number.isInteger(ans) ? 'number' : 'decimal',
      prompt: `${dividend} ÷ ${factor} = ؟`,
      expectedAnswer: formatCleanDecimal(ans),
      numericAnswer: ans,
      explanation: `${dividend} ÷ ${factor} = ${formatCleanDecimal(ans)}`,
    };
  }

  if (type === 'compound') {
    const mode = secureRandomInt(0, 1);
    if (mode === 0) {
      // تجميع وتقريب
      const unit = pickOne([10, 100]);
      const n = unit === 10 ? secureRandomInt(112, 988) : secureRandomInt(125, 9850);
      const ans = Math.round(n / unit) * unit;
      const unitLabel = unit === 10 ? 'عشرة' : 'مئة';
      return {
        id,
        year: 5,
        difficulty,
        type: 'compound',
        answerMode: 'number',
        prompt: `قرّب العدد ${n} إلى أقرب ${unitLabel}:`,
        expectedAnswer: String(ans),
        numericAnswer: ans,
        explanation: `أقرب ${unitLabel} للعدد ${n} هو ${ans}`,
      };
    }
    const a = secureRandomInt(4, 18);
    const b = secureRandomInt(2, 12);
    const c = secureRandomInt(2, 6);
    const ans = (a + b) * c;
    return {
      id,
      year: 5,
      difficulty,
      type: 'compound',
      answerMode: 'number',
      prompt: `(${a} + ${b}) × ${c} = ؟`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${a + b} × ${c} = ${ans}`,
    };
  }

  if (type === 'compare') {
    const a = secureRandomInt(105, 995) / 100;
    const b = secureRandomInt(105, 995) / 100;
    const sym = compareSymbol(a, b);
    return {
      id,
      year: 5,
      difficulty,
      type: 'compare',
      answerMode: 'compare',
      prompt: `قارن بين العددين: ${formatCleanDecimal(a)}  ___  ${formatCleanDecimal(b)}`,
      expectedAnswer: sym,
      numericAnswer: null,
      explanation: `${formatCleanDecimal(a)} ${sym} ${formatCleanDecimal(b)}`,
    };
  }

  if (type === 'missing') {
    const a10 = secureRandomInt(12, 65);
    const b10 = secureRandomInt(8, 35);
    const sum = (a10 + b10) / 10;
    return {
      id,
      year: 5,
      difficulty,
      type: 'missing',
      answerMode: 'decimal',
      prompt: `${formatCleanDecimal(a10 / 10)} + ؟ = ${formatCleanDecimal(sum)}`,
      expectedAnswer: formatCleanDecimal(b10 / 10),
      numericAnswer: b10 / 10,
      explanation: `${formatCleanDecimal(a10 / 10)} + ${formatCleanDecimal(b10 / 10)} = ${formatCleanDecimal(sum)}`,
    };
  }

  // direct: جمع أو طرح أعشار
  const isAdd = secureRandomInt(0, 1) === 0;
  if (isAdd) {
    const a10 = secureRandomInt(15, 145);
    const b10 = secureRandomInt(12, 95);
    const ans = (a10 + b10) / 10;
    return {
      id,
      year: 5,
      difficulty,
      type: 'direct',
      answerMode: 'decimal',
      prompt: `${formatCleanDecimal(a10 / 10)} + ${formatCleanDecimal(b10 / 10)} = ؟`,
      expectedAnswer: formatCleanDecimal(ans),
      numericAnswer: ans,
      explanation: `${formatCleanDecimal(a10 / 10)} + ${formatCleanDecimal(b10 / 10)} = ${formatCleanDecimal(ans)}`,
    };
  }

  const a10 = secureRandomInt(45, 185);
  const b10 = secureRandomInt(11, a10 - 1);
  const ans = (a10 - b10) / 10;
  return {
    id,
    year: 5,
    difficulty,
    type: 'direct',
    answerMode: 'decimal',
    prompt: `${formatCleanDecimal(a10 / 10)} − ${formatCleanDecimal(b10 / 10)} = ؟`,
    expectedAnswer: formatCleanDecimal(ans),
    numericAnswer: ans,
    explanation: `${formatCleanDecimal(a10 / 10)} − ${formatCleanDecimal(b10 / 10)} = ${formatCleanDecimal(ans)}`,
  };
}

function buildYear6(difficulty: MathDifficulty, type: MathQuestionType): MathQuestion {
  const id = makeId(6, difficulty);

  if (type === 'compound') {
    const mode = secureRandomInt(0, 2);
    if (mode === 0) {
      // أولويات العمليات: a + b × c
      const a = secureRandomInt(5, 30);
      const b = secureRandomInt(2, 9);
      const c = secureRandomInt(2, 9);
      const ans = a + b * c;
      return {
        id,
        year: 6,
        difficulty,
        type: 'compound',
        answerMode: 'number',
        prompt: `${a} + ${b} × ${c} = ؟`,
        expectedAnswer: String(ans),
        numericAnswer: ans,
        explanation: `نبدأ بالضرب: ${b} × ${c} = ${b * c}، ثم + ${a} = ${ans}`,
      };
    }
    if (mode === 1) {
      // أولويات العمليات مع طرح مضمون غير سالب
      const b = secureRandomInt(2, 7);
      const c = secureRandomInt(2, 7);
      const prod = b * c;
      const a = prod + secureRandomInt(4, 35);
      const ans = a - prod;
      return {
        id,
        year: 6,
        difficulty,
        type: 'compound',
        answerMode: 'number',
        prompt: `${a} − ${b} × ${c} = ؟`,
        expectedAnswer: String(ans),
        numericAnswer: ans,
        explanation: `نبدأ بالضرب: ${b} × ${c} = ${prod}، ثم ${a} − ${prod} = ${ans}`,
      };
    }
    // معدل عددين
    const avg = secureRandomInt(10, 40);
    const delta = secureRandomInt(2, 9);
    const n1 = avg - delta;
    const n2 = avg + delta;
    return {
      id,
      year: 6,
      difficulty,
      type: 'compound',
      answerMode: 'number',
      prompt: `ما هو معدل العددين ${n1} و ${n2}؟`,
      expectedAnswer: String(avg),
      numericAnswer: avg,
      explanation: `(${n1} + ${n2}) ÷ 2 = ${avg}`,
    };
  }

  if (type === 'mul_10_100') {
    const pct = pickOne([10, 25, 50]);
    const step = pct === 25 ? 4 : pct === 10 ? 10 : 2;
    const mult = secureRandomInt(3, 25);
    const base = step * mult;
    const ans = (base * pct) / 100;
    return {
      id,
      year: 6,
      difficulty,
      type: 'mul_10_100',
      answerMode: 'number',
      prompt: `احسب ${pct}% من العدد ${base}:`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `${pct}% من ${base} = ${ans}`,
    };
  }

  if (type === 'compare') {
    const fracNum = pickOne([1, 2, 3]);
    const fracVal = fracNum / 4; // 0.25, 0.5, 0.75
    const decVal = pickOne([0.2, 0.25, 0.5, 0.6, 0.75, 0.8]);
    const sym = compareSymbol(fracVal, decVal);
    return {
      id,
      year: 6,
      difficulty,
      type: 'compare',
      answerMode: 'compare',
      prompt: `قارن بين: ${fracNum}/4  ___  ${formatCleanDecimal(decVal)}`,
      expectedAnswer: sym,
      numericAnswer: null,
      explanation: `${fracNum}/4 = ${formatCleanDecimal(fracVal)} ${sym} ${formatCleanDecimal(decVal)}`,
    };
  }

  if (type === 'missing') {
    const b = secureRandomInt(2, 9);
    const c = secureRandomInt(3, 12);
    const extra = secureRandomInt(4, 25);
    const total = b * c + extra;
    return {
      id,
      year: 6,
      difficulty,
      type: 'missing',
      answerMode: 'number',
      prompt: `؟ + ${b} × ${c} = ${total}`,
      expectedAnswer: String(extra),
      numericAnswer: extra,
      explanation: `${b} × ${c} = ${b * c}، والعدد الناقص هو ${extra}`,
    };
  }

  // direct: كسور وعشريات
  const isFrac = secureRandomInt(0, 1) === 0;
  if (isFrac) {
    const denom = pickOne([4, 5]);
    const numer = secureRandomInt(2, denom - 1);
    const unit = secureRandomInt(4, 20);
    const base = denom * unit;
    const ans = numer * unit;
    return {
      id,
      year: 6,
      difficulty,
      type: 'direct',
      answerMode: 'number',
      prompt: `احسب ${numer}/${denom} من العدد ${base}:`,
      expectedAnswer: String(ans),
      numericAnswer: ans,
      explanation: `(${base} ÷ ${denom}) × ${numer} = ${ans}`,
    };
  }

  const a10 = secureRandomInt(15, 125);
  const mult = pickOne([2, 4, 5]);
  const ans = Math.round((a10 / 10) * mult * 100) / 100;
  return {
    id,
    year: 6,
    difficulty,
    type: 'direct',
    answerMode: Number.isInteger(ans) ? 'number' : 'decimal',
    prompt: `${formatCleanDecimal(a10 / 10)} × ${mult} = ؟`,
    expectedAnswer: formatCleanDecimal(ans),
    numericAnswer: ans,
    explanation: `${formatCleanDecimal(a10 / 10)} × ${mult} = ${formatCleanDecimal(ans)}`,
  };
}

export function generateQuestion(
  year: TunisianYear,
  difficulty: MathDifficulty,
  forcedType?: MathQuestionType,
): MathQuestion {
  const spec = TUNISIAN_MATH_CURRICULUM[year];
  const qType =
    forcedType && spec.allowedTypes.includes(forcedType)
      ? forcedType
      : pickOne(spec.allowedTypes);

  let q: MathQuestion;
  switch (year) {
    case 1:
      q = buildYear1(difficulty, qType);
      break;
    case 2:
      q = buildYear2(difficulty, qType);
      break;
    case 3:
      q = buildYear3(difficulty, qType);
      break;
    case 4:
      q = buildYear4(difficulty, qType);
      break;
    case 5:
      q = buildYear5(difficulty, qType);
      break;
    case 6:
      q = buildYear6(difficulty, qType);
      break;
  }

  // ضمان صارم: لا نتيجة سالبة أبداً
  if (q.numericAnswer !== null && q.numericAnswer < 0) {
    return generateQuestion(year, difficulty, 'direct');
  }

  return q;
}

export function generateSession(
  year: TunisianYear,
  difficulty: MathDifficulty,
  count: number = 10,
): MathQuestion[] {
  const spec = TUNISIAN_MATH_CURRICULUM[year];
  const result: MathQuestion[] = [];
  const seenPrompts = new Set<string>();

  for (let idx = 0; idx < count; idx++) {
    // تنويع مضمون للأنواع المتاحة داخل الجلسة
    const preferredType = spec.allowedTypes[idx % spec.allowedTypes.length];
    let candidate = generateQuestion(year, difficulty, preferredType);
    let guard = 0;

    while (seenPrompts.has(candidate.prompt) && guard < 40) {
      const nextType = guard > 15 ? undefined : preferredType;
      candidate = generateQuestion(year, difficulty, nextType);
      guard++;
    }

    seenPrompts.add(candidate.prompt);
    result.push(candidate);
  }

  return result;
}
