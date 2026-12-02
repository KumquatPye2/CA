import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEFAULTS, createExperiment, validateExperiment, nextRow, ruleOutput, simulate, toCSV, preset } from '../public/automaton.js';

const originalCases = JSON.parse(await readFile(new URL('./fixtures/original-ca.json', import.meta.url), 'utf8'));

test('all 256 rules match histories computed by the original DLL', () => {
  assert.equal(originalCases.length, 256);
  for (const fixture of originalCases) {
    const config = validateExperiment({ ...DEFAULTS, rule: fixture.rule, width: 8, generations: 6, pattern: 'custom', initialState: [...fixture.history[0]].map(Number) });
    const actual = simulate(config).map(row => row.join(''));
    assert.deepEqual(actual, fixture.history, `Rule ${fixture.rule}`);
  }
});

test('original defaults preserve Rule 110, held edges, and the rightmost seed', () => {
  const experiment = createExperiment(DEFAULTS);
  assert.equal(experiment.rule, 110);
  assert.equal(experiment.width, 250);
  assert.equal(experiment.generations, 250);
  assert.equal(experiment.boundary, 'fixed');
  assert.equal(experiment.initialState.reduce((sum, bit) => sum + bit, 0), 1);
  assert.equal(experiment.initialState[249], 1);
  const history = simulate(experiment);
  assert.equal(history.length, 250);
  assert.ok(history.every(row => row[0] === 0 && row[249] === 1));
  assert.deepEqual(history.slice(0, 5).map(row => row.slice(-8).join('')), ['00000001','00000011','00000111','00001101','00011111']);
});

test('rule bit ordering is 111 through 000, matching the original rules list', () => {
  assert.deepEqual([7,6,5,4,3,2,1,0].map(input => ruleOutput(110, (input >> 2) & 1, (input >> 1) & 1, input & 1)), [0,1,1,0,1,1,1,0]);
});

test('synchronous Rule 90 produces the expected triangular rows', () => {
  const experiment = createExperiment({ ...DEFAULTS, rule: 90, width: 9, generations: 4, boundary: 'zero', pattern: 'center' });
  assert.deepEqual(simulate(experiment).map(row => row.join('')), ['000010000','000101000','001000100','010101010']);
});

test('boundary modes distinguish held cells, a ring, and outside-off cells', () => {
  assert.equal(nextRow([1,0,0], 90, 'fixed').join(''), '110');
  assert.equal(nextRow([1,0,0], 90, 'wrap').join(''), '011');
  assert.equal(nextRow([1,0,0], 90, 'zero').join(''), '010');
});

test('seeded rows are reproducible, and centered and custom rows are exact', () => {
  const settings = { ...DEFAULTS, pattern: 'random' };
  assert.deepEqual(createExperiment(settings), createExperiment(settings));
  assert.notDeepEqual(createExperiment(settings).initialState, createExperiment({ ...settings, seed: 43 }).initialState);
  assert.equal(createExperiment({ ...DEFAULTS, width: 4, pattern: 'center' }).initialState.join(''), '0010');
  const custom = createExperiment({ ...DEFAULTS, width: 3, pattern: 'custom', initialState: [1,0,1] });
  assert.deepEqual(custom.initialState, [1,0,1]);
});

test('updates do not mutate input rows or the saved initial state', () => {
  const row = [0,1,0,1,1,0];
  const before = [...row];
  nextRow(row, 30, 'wrap');
  assert.deepEqual(row, before);
  const experiment = createExperiment(DEFAULTS);
  const saved = structuredClone(experiment);
  simulate(experiment);
  assert.deepEqual(experiment, saved);
});

test('rejects malformed parameters and imported rows', () => {
  for (const changes of [{ rule: -1 }, { rule: 256 }, { rule: null }, { rule: true }, { width: 2 }, { width: 513 }, { width: 3.5 }, { generations: 0 }, { generations: 2001 }, { seed: -1 }, { seed: '' }, { boundary: 'bad' }, { pattern: 'bad' }, { version: 2 }]) {
    assert.throws(() => createExperiment({ ...DEFAULTS, ...changes }));
  }
  for (const initialState of [[0,1], [0,1,2], [0,true,1], null]) assert.throws(() => validateExperiment({ ...DEFAULTS, width: 3, initialState }));
});

test('JSON round trip preserves the exact initial row without regenerating it', () => {
  const experiment = createExperiment({ ...DEFAULTS, pattern: 'random', seed: 0 });
  experiment.initialState[2] ^= 1;
  const imported = validateExperiment(JSON.parse(JSON.stringify(experiment)));
  assert.deepEqual(imported, experiment);
  assert.deepEqual(simulate(imported), simulate(experiment));
});

test('minimum and maximum simulation sizes work', () => {
  assert.equal(simulate(createExperiment({ ...DEFAULTS, generations: 1, width: 3 })).length, 1);
  const history = simulate(createExperiment({ ...DEFAULTS, rule: 90, pattern: 'random', boundary: 'wrap', width: 512, generations: 2000 }));
  assert.equal(history.length, 2000);
  assert.equal(history.at(-1).length, 512);
  assert.ok(history.at(-1).every(bit => bit === 0 || bit === 1));
});

test('CSV includes generation zero and all computed rows', () => {
  assert.equal(toCSV([[0,1,0],[1,0,1]]), 'generation,cell_0,cell_1,cell_2\n0,0,1,0\n1,1,0,1\n');
});

test('all example rules generate valid reproducible experiments', () => {
  for (const rule of [110,30,90,184]) {
    const value = createExperiment(preset(rule));
    assert.equal(value.rule, rule);
    assert.deepEqual(value, createExperiment(preset(rule)));
  }
});
