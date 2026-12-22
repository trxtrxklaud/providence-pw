import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const loaded = await import('../src/modules/kids/games/reflectionGames.ts')
  .then((module) => ({ module, error: null }))
  .catch((error) => ({ module: null, error }));

function api() {
  assert.ifError(loaded.error);
  assert.equal(typeof loaded.module.generateReflectionPilotGames, 'function');
  assert.equal(typeof loaded.module.validateReflectionPilotGames, 'function');
  assert.equal(typeof loaded.module.adaptPilotGame, 'function');
  return loaded.module;
}

function simpleSequenceCandidates(terms) {
  const candidates = new Set();
  const differences = terms.slice(1).map((value, index) => value - terms[index]);

  if (differences.every((difference) => difference === differences[0])) {
    candidates.add(terms.at(-1) + differences[0]);
  }

  if (terms.every((value) => value > 0)) {
    const ratios = terms.slice(1).map((value, index) => value / terms[index]);
    if (ratios.every((ratio) => Number.isInteger(ratio) && ratio === ratios[0])) {
      candidates.add(terms.at(-1) * ratios[0]);
    }
  }

  const secondDifferences = differences.slice(1).map((value, index) => value - differences[index]);
  if (secondDifferences.length > 0 && secondDifferences.every((value) => value === secondDifferences[0])) {
    candidates.add(terms.at(-1) + differences.at(-1) + secondDifferences[0]);
  }

  if (differences.length >= 2 && differences.at(-1) === differences.at(-3)) {
    candidates.add(terms.at(-1) + differences.at(-2));
  }

  return [...candidates];
}

function solveFromDisplayedData(question) {
  if (question.donnees.kind === 'sequence') {
    const candidates = simpleSequenceCandidates(question.donnees.termes);
    assert.equal(candidates.length, 1, `Competing simple sequence rules: ${candidates}`);
    return String(candidates[0]);
  }

  if (question.donnees.kind === 'mental') {
    const { operation, operands } = question.donnees;
    if (operation === 'addition') return String(operands[0] + operands[1]);
    if (operation === 'double') return String(operands[0] * 2);
    if (operation === 'difference') return String(operands[0] - operands[1]);
    assert.fail(`Unknown mental operation: ${operation}`);
  }

  if (question.donnees.kind === 'ordering') {
    const { direction } = question.donnees;
    const separator = direction === 'descending' ? ' > ' : ' < ';
    const labels = [...question.donnees.items]
      .sort((left, right) => direction === 'descending'
        ? right.valeur - left.valeur
        : left.valeur - right.valeur)
      .map((item) => item.etiquette);
    return labels.join(separator);
  }

  assert.fail(`Unknown data kind: ${question.donnees.kind}`);
}

test('generator returns exactly 15 new grade-3 pilot games, five per requested type', () => {
  const { generateReflectionPilotGames } = api();
  const games = generateReflectionPilotGames(0x5eed1234);
  assert.equal(games.length, 15);
  assert.deepEqual(
    Object.fromEntries(['sequence', 'mental', 'ordering'].map((type) => [type, games.filter((game) => game.type === type).length])),
    { sequence: 5, mental: 5, ordering: 5 },
  );
  assert.ok(games.every((game) => game.niveau === 3 && game.questions.length === 5));
  assert.ok(games.every((game) => game.difficulte >= 1 && game.difficulte <= 3));
});

test('every generated question has exactly one independently solved option and a unique simple sequence continuation', () => {
  const { generateReflectionPilotGames } = api();
  const games = generateReflectionPilotGames(0x5eed1234);

  for (const game of games) {
    for (const question of game.questions) {
      const answer = solveFromDisplayedData(question);
      assert.equal(question.options.filter((option) => option === answer).length, 1, question.id);
      if (question.donnees.kind === 'sequence') {
        assert.ok([2, 5, 10].includes(question.regle_test?.pas), `${question.id}: unsupported pilot counting step`);
        assert.equal(question.regle_test?.type, 'progression_arithmetique');
        assert.equal(question.regle_test?.pas, question.donnees.termes[1] - question.donnees.termes[0]);
      }
    }
  }
});

test('ordering pilot contains at least ten independently solved descending questions', () => {
  const { generateReflectionPilotGames } = api();
  const ordering = generateReflectionPilotGames(0x5eed1234)
    .filter((game) => game.type === 'ordering')
    .flatMap((game) => game.questions);
  const descending = ordering.filter((question) => question.donnees.direction === 'descending');
  assert.equal(ordering.length, 25);
  assert.ok(descending.length >= 10, `expected at least 10 descending questions, got ${descending.length}`);
  assert.ok(ordering.some((question) => question.donnees.direction === 'ascending'));
  for (const question of ordering) {
    const answer = solveFromDisplayedData(question);
    assert.equal(question.options.filter((option) => option === answer).length, 1, question.id);
  }
});

test('validator rejects a pilot with fewer than ten descending ordering questions', () => {
  const { generateReflectionPilotGames, validateReflectionPilotGames } = api();
  const games = generateReflectionPilotGames(0x5eed1234);
  let changed = 0;
  for (const game of games.filter((item) => item.type === 'ordering')) {
    for (const question of game.questions) {
      if (question.donnees.direction === 'descending' && changed < 6) {
        question.donnees.direction = 'ascending';
        changed += 1;
      }
    }
  }
  assert.equal(changed, 6);
  assert.ok(validateReflectionPilotGames(games).some((issue) => issue.includes('at least ten descending')));
});

test('generated pilot remains valid across 300 deterministic seeds', () => {
  const { generateReflectionPilotGames, validateReflectionPilotGames } = api();
  for (let seed = 1; seed <= 300; seed += 1) {
    const games = generateReflectionPilotGames(seed);
    const issues = validateReflectionPilotGames(games);
    assert.deepEqual(issues, [], `seed ${seed}: ${issues.slice(0, 3).join('; ')}`);
    for (const game of games) {
      for (const question of game.questions) {
        const independentlySolved = solveFromDisplayedData(question);
        assert.equal(question.options.filter((option) => option === independentlySolved).length, 1, `seed ${seed}: ${question.id}`);
      }
    }
  }
});

test('validator accepts generated data and rejects invalid index, duplicate ids, answer leakage, and equivalent options', () => {
  const { generateReflectionPilotGames, validateReflectionPilotGames } = api();
  const games = generateReflectionPilotGames(0x5eed1234);
  assert.deepEqual(validateReflectionPilotGames(games), []);

  const badIndex = structuredClone(games);
  badIndex[0].questions[0].reponse_index = badIndex[0].questions[0].options.length;
  assert.ok(validateReflectionPilotGames(badIndex).some((issue) => issue.includes('reponse_index')));

  const duplicateId = structuredClone(games);
  duplicateId[1].id = duplicateId[0].id;
  assert.ok(validateReflectionPilotGames(duplicateId).some((issue) => issue.includes('duplicate') || issue.includes('dupli')));

  const answerLeak = structuredClone(games);
  const question = answerLeak[0].questions[0];
  question.donnees.termes.push(Number(question.options[question.reponse_index]));
  assert.ok(validateReflectionPilotGames(answerLeak).some((issue) => issue.includes('answer') || issue.includes('réponse')));

  const equivalent = structuredClone(games);
  equivalent[5].questions[0].options[1] = equivalent[5].questions[0].options[0];
  assert.ok(validateReflectionPilotGames(equivalent).some((issue) => issue.includes('equivalent') || issue.includes('équivalent')));

  const malformed = structuredClone(games);
  malformed[0].questions = null;
  assert.ok(validateReflectionPilotGames(malformed).some((issue) => issue.includes('questions must be an array')));
});

test('adapter maps the zero-based source index to KidsGame.correctIndex without changing existing schema', () => {
  const { generateReflectionPilotGames, adaptPilotGame } = api();
  const source = generateReflectionPilotGames(0x5eed1234)[0];
  const adapted = adaptPilotGame(source, 'ar');

  assert.equal(adapted.level, 3);
  assert.equal(adapted.questions.length, 5);
  for (let index = 0; index < source.questions.length; index += 1) {
    assert.equal(adapted.questions[index].correctIndex, source.questions[index].reponse_index);
    assert.equal(adapted.questions[index].id, source.questions[index].id);
  }
});

test('validator rejects corrupted schema, duplicate prompts and out-of-domain distractors without throwing', () => {
  const { generateReflectionPilotGames, validateReflectionPilotGames } = api();
  const cases = [
    ['sequence distractor above range', (games) => { games[0].questions[0].options = games[0].questions[0].options.map((option, index) => index === games[0].questions[0].reponse_index ? option : '10000'); }],
    ['sequence equivalent options', (games) => { const q = games[0].questions[0]; q.options[(q.reponse_index + 1) % 4] = `0${q.options[q.reponse_index]}`; }],
    ['negative mental distractor', (games) => { const q = games[5].questions[0]; q.options[(q.reponse_index + 1) % 4] = '-1'; }],
    ['missing explanation', (games) => { delete games[0].questions[0].explication_ar; }],
    ['missing game title', (games) => { delete games[0].titre_fr; }],
    ['mismatched displayed kind', (games) => { games[0].questions[0].donnees = { kind: 'mental', operation: 'double', operands: [20] }; }],
    ['unknown operation', (games) => { games[5].questions[0].donnees.operation = 'division'; }],
    ['unknown monetary unit', (games) => { games[5].questions[0].donnees.unite = 'euro'; }],
    ['null ordering card', (games) => { games[10].questions[0].donnees.items[0] = null; }],
    ['duplicate displayed prompt', (games) => { const source = games[0].questions[0]; games[0].questions[1] = { ...structuredClone(source), id: games[0].questions[1].id }; }],
    ['inconsistent sequence explanation', (games) => { const q = games[0].questions[0]; q.explication_fr = `Le nombre suivant est ${q.options[q.reponse_index]}, car on ajoute 0 à chaque fois.`; }],
  ];
  for (const [name, mutate] of cases) {
    const games = generateReflectionPilotGames(0x5eed1234);
    mutate(games);
    assert.notDeepEqual(validateReflectionPilotGames(games), [], name);
  }
});

test('bundled pilot is independently solvable with answer indices withheld', () => {
  const { LEVEL_3_REFLECTION_PILOT } = api();
  const blindDeck = LEVEL_3_REFLECTION_PILOT
    .flatMap((game) => game.questions.map(({ id, donnees, options }) => ({
      id,
      donnees: structuredClone(donnees),
      options: [...options],
    })));
  const solutions = new Map(blindDeck.map((question) => [question.id, solveFromDisplayedData(question)]));
  assert.equal(solutions.size, 75);
  assert.equal(blindDeck.filter((question) => question.donnees.kind === 'ordering' && question.donnees.direction === 'descending').length, 15);
  for (const game of LEVEL_3_REFLECTION_PILOT) {
    for (const question of game.questions) {
      if (!solutions.has(question.id)) continue;
      assert.equal(question.options.filter((option) => option === solutions.get(question.id)).length, 1, question.id);
      assert.equal(question.options[question.reponse_index], solutions.get(question.id), question.id);
    }
  }
});

test('blind generated content passes independent language and answer audits', () => {
  const { generateReflectionPilotGames } = api();
  const games = generateReflectionPilotGames(0x5eed1234).map((game) => ({
    ...game,
    questions: game.questions.map(({ reponse_index: _answerIndex, ...question }) => question),
  }));
  const audit = spawnSync(
    'python',
    ['C:\\laragon\\www\\providence-pwa-live\\tests\\reflection-games-audit.py'],
    { input: JSON.stringify(games), encoding: 'utf8', windowsHide: true },
  );
  assert.equal(audit.status, 0, `${audit.stdout}\n${audit.stderr}`);
  assert.match(audit.stdout, /PASS.*75/);
});
