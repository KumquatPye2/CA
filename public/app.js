import { DEFAULTS, LIMITS, integer, createExperiment, validateExperiment, simulate, nextRow, ruleOutput, toCSV, preset } from './automaton.js';

const $ = id => document.getElementById(id);
let experiment;
let history;
let generation = 249;
let cell = 0;
const patternLabels = { right: 'RIGHTMOST CELL', center: 'CENTER CELL', random: 'SEEDED RANDOM', custom: 'CUSTOM ROW' };
const boundaryNotes = { fixed: 'First and last cells keep their starting states.', wrap: 'The first and last cells are neighbors on a ring.', zero: 'Outside cells are 0. Visible edge cells still update.' };

function notice(message = '', error = false) {
  $('notice').hidden = !message;
  $('notice').textContent = message;
  $('notice').classList.toggle('error', error);
}

function attempt(action) { try { action(); } catch (error) { notice(error.message, true); } }

function updateControls() {
  $('seed-field').hidden = $('pattern').value !== 'random';
  $('seed').disabled = $('pattern').value !== 'random';
  $('boundary-note').textContent = boundaryNotes[$('boundary').value];
}

function setForm(config) {
  for (const name of ['rule', 'width', 'generations', 'pattern', 'boundary', 'seed']) $(name).value = config[name];
  updateControls();
}

function readForm() {
  return {
    version: 1, rule: $('rule').value, width: $('width').value,
    generations: $('generations').value, pattern: $('pattern').value,
    boundary: $('boundary').value,
    seed: $('pattern').value === 'random' ? $('seed').value : experiment?.seed ?? DEFAULTS.seed,
    initialState: experiment?.initialState
  };
}

function run(value) {
  const config = validateExperiment(value);
  const computed = simulate(config);
  experiment = config; history = computed;
  generation = history.length - 1;
  cell = Math.min(cell, config.width - 1);
  render();
}

function render() {
  const row = history[generation];
  const active = row.reduce((sum, bit) => sum + bit, 0);
  const bits = experiment.rule.toString(2).padStart(8, '0');
  $('rule-badge').textContent = `RULE ${experiment.rule}`;
  $('stat-rule').textContent = experiment.rule;
  $('stat-bits').textContent = bits;
  $('stat-width').textContent = experiment.width;
  $('stat-active').textContent = `${active} / ${experiment.width}`;
  $('stat-density').textContent = `${(active / experiment.width * 100).toFixed(1)}% on in the selected row`;
  $('stat-generation').textContent = generation;
  $('stat-total').textContent = `of ${history.length.toLocaleString('en-US')} computed rows`;
  $('plot-summary').textContent = `${experiment.width} cells × ${history.length} generations`;
  $('inspect-generation').max = history.length - 1;
  $('inspect-generation').value = generation;
  $('inspect-label').textContent = generation;
  $('inspect-end').textContent = history.length - 1;
  $('inspect-cell').max = experiment.width - 1;
  $('inspect-cell').value = cell;
  $('edit-cell').max = experiment.width - 1;
  if (Number($('edit-cell').value) >= experiment.width) $('edit-cell').value = experiment.width - 1;
  $('cell-state').textContent = `${row[cell] ? 'On' : 'Off'} · ${row[cell]}`;
  const changes = generation === 0 ? 0 : row.reduce((sum, bit, index) => sum + (bit !== history[generation - 1][index] ? 1 : 0), 0);
  $('change-summary').textContent = generation === 0 ? 'Initial generation' : `${changes} cells changed from generation ${generation - 1}`;
  $('binary-label').textContent = bits;
  $('pattern-label').textContent = patternLabels[experiment.pattern];
  $('step').disabled = history.length >= LIMITS.generations;
  $('evolution').setAttribute('aria-label', `Rule ${experiment.rule}: ${experiment.width} cells, ${history.length} generations. Selected generation ${generation} has ${active} active cells. Cell ${cell} is ${row[cell]}.`);
  $('initial-row').setAttribute('aria-label', `Initial row of ${experiment.width} cells. ${experiment.initialState.reduce((sum, bit) => sum + bit, 0)} cells on. Use the cell index and Toggle cell button to edit.`);
  drawEvolution(); drawInitial(); renderRules();
}

function drawEvolution() {
  const canvas = $('evolution');
  const buffer = document.createElement('canvas');
  buffer.width = experiment.width; buffer.height = history.length;
  const context = buffer.getContext('2d');
  const pixels = context.createImageData(buffer.width, buffer.height);
  for (let row = 0; row < history.length; row++) for (let column = 0; column < experiment.width; column++) {
    const offset = (row * experiment.width + column) * 4;
    pixels.data[offset] = history[row][column] ? 105 : 23;
    pixels.data[offset + 1] = history[row][column] ? 203 : 55;
    pixels.data[offset + 2] = history[row][column] ? 226 : 68;
    pixels.data[offset + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  canvas.width = Math.max(1000, experiment.width * 3);
  canvas.height = Math.max(360, history.length * 2);
  canvas.style.height = `${canvas.height}px`;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buffer, 0, 0, canvas.width, canvas.height);
  const rowHeight = canvas.height / history.length;
  ctx.strokeStyle = '#edc36a'; ctx.lineWidth = 1;
  ctx.strokeRect(.5, generation * rowHeight + .5, canvas.width - 1, Math.max(1, rowHeight - 1));
}

function drawInitial() {
  const canvas = $('initial-row');
  canvas.width = Math.max(1000, experiment.width * 3); canvas.height = 36;
  const ctx = canvas.getContext('2d');
  const width = canvas.width / experiment.width;
  experiment.initialState.forEach((bit, index) => { ctx.fillStyle = bit ? '#69cbe2' : '#173744'; ctx.fillRect(index * width, 0, Math.ceil(width), 36); });
  if (experiment.width <= 128) {
    ctx.strokeStyle = '#244b5a'; ctx.lineWidth = 1; ctx.beginPath();
    for (let index = 1; index < experiment.width; index++) { ctx.moveTo(index * width, 0); ctx.lineTo(index * width, 36); }
    ctx.stroke();
  }
}

function renderRules() {
  const cards = [];
  for (let input = 7; input >= 0; input--) {
    const pattern = input.toString(2).padStart(3, '0');
    const output = ruleOutput(experiment.rule, (input >> 2) & 1, (input >> 1) & 1, input & 1);
    const button = document.createElement('button');
    button.className = 'rule-card'; button.type = 'button';
    button.setAttribute('aria-label', `Neighborhood ${pattern}, output ${output}. Toggle output.`);
    button.setAttribute('aria-pressed', String(output === 1));
    const neighborhood = document.createElement('span'); neighborhood.className = 'neighborhood'; neighborhood.setAttribute('aria-hidden', 'true');
    for (const bit of pattern) { const square = document.createElement('i'); square.className = `mini-cell${bit === '1' ? ' on' : ''}`; neighborhood.append(square); }
    const label = document.createElement('span'); label.className = 'rule-pattern'; label.textContent = pattern;
    const square = document.createElement('span'); square.className = `output-cell${output ? ' on' : ''}`; square.textContent = output;
    button.append(neighborhood, label, square);
    button.addEventListener('click', () => {
      const config = { ...experiment, rule: experiment.rule ^ (1 << input) };
      run(config); setForm(experiment); notice(`Rule changed to ${experiment.rule}. Rerun from the same initial row.`);
      $('rule-table').children[7 - input].focus({ preventScroll: true });
    });
    cards.push(button);
  }
  $('rule-table').replaceChildren(...cards);
}

function scrollToGeneration() {
  const container = $('plot-scroll');
  const y = generation / history.length * $('evolution').clientHeight;
  container.scrollTop = Math.max(0, y - container.clientHeight / 2);
}

function editInitial(index, clear = false) {
  const initialState = clear ? Array(experiment.width).fill(0) : [...experiment.initialState];
  if (!clear) initialState[index] ^= 1;
  run({ ...experiment, pattern: 'custom', initialState });
  setForm(experiment);
  notice(clear ? 'Initial row cleared. Experiment rerun.' : `Initial cell ${index} flipped. Experiment rerun.`);
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('controls').addEventListener('submit', event => { event.preventDefault(); attempt(() => { run(createExperiment(readForm())); notice(); }); });
$('pattern').addEventListener('change', updateControls);
$('boundary').addEventListener('change', updateControls);
$('shuffle').addEventListener('click', () => { $('seed').value = crypto.getRandomValues(new Uint32Array(1))[0]; });
document.querySelectorAll('[data-rule]').forEach(button => button.addEventListener('click', () => attempt(() => { const config = createExperiment(preset(Number(button.dataset.rule))); run(config); setForm(experiment); notice(); })));
$('inspect-generation').addEventListener('input', () => { generation = Number($('inspect-generation').value); render(); scrollToGeneration(); });
$('inspect-cell').addEventListener('input', () => {
  const value = $('inspect-cell').value;
  const index = Number(value);
  if (value.trim() !== '' && Number.isInteger(index) && index >= 0 && index < experiment.width) { cell = index; render(); }
});
$('inspect-cell').addEventListener('change', () => attempt(() => { cell = integer($('inspect-cell').value, 0, experiment.width - 1, 'Cell index'); render(); }));
$('evolution').addEventListener('click', event => {
  const bounds = $('evolution').getBoundingClientRect();
  generation = Math.max(0, Math.min(history.length - 1, Math.floor((event.clientY - bounds.top) / bounds.height * history.length)));
  cell = Math.max(0, Math.min(experiment.width - 1, Math.floor((event.clientX - bounds.left) / bounds.width * experiment.width)));
  render();
});
$('step').addEventListener('click', () => attempt(() => {
  if (history.length >= LIMITS.generations) throw new Error('Reached 2,000 rows. Reset or generate a new experiment to continue.');
  history.push(nextRow(history.at(-1), experiment.rule, experiment.boundary)); generation = history.length - 1;
  render(); scrollToGeneration(); notice();
}));
$('rerun').addEventListener('click', () => { run(experiment); notice('Rerun from the initial row using the experiment’s configured generation count.'); });
$('reset').addEventListener('click', () => { history = [Uint8Array.from(experiment.initialState)]; generation = 0; render(); notice('Reset to generation 0. Step forward or rerun the full experiment.'); });
$('initial-row').addEventListener('click', event => {
  const bounds = $('initial-row').getBoundingClientRect();
  const index = Math.max(0, Math.min(experiment.width - 1, Math.floor((event.clientX - bounds.left) / bounds.width * experiment.width)));
  $('edit-cell').value = index; editInitial(index);
});
$('toggle-cell').addEventListener('click', () => attempt(() => editInitial(integer($('edit-cell').value, 0, experiment.width - 1, 'Cell index'))));
$('clear-row').addEventListener('click', () => editInitial(0, true));
$('save').addEventListener('click', () => {
  download(new Blob([JSON.stringify(experiment, null, 2) + '\n'], { type: 'application/json' }), `cellular-rule-${experiment.rule}.json`);
  notice('Experiment saved with its exact initial row and configured generation count. CSV exports contain the current computed history.');
});
$('open').addEventListener('change', async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    if (file.size > 128 * 1024) throw new Error('Choose an experiment JSON file smaller than 128 KB.');
    const config = validateExperiment(JSON.parse(await file.text()));
    run(config); setForm(experiment); notice('Experiment opened. Initial row and parameters restored.');
  } catch (error) { notice(`Could not open experiment: ${error.message}`, true); }
  event.target.value = '';
});
$('export-csv').addEventListener('click', () => download(new Blob([toCSV(history)], { type: 'text/csv;charset=utf-8' }), `cellular-rule-${experiment.rule}.csv`));
$('export-png').addEventListener('click', () => $('evolution').toBlob(blob => { if (blob) download(blob, `cellular-rule-${experiment.rule}.png`); else notice('PNG export failed. Please try again.', true); }));
$('help').addEventListener('click', () => $('guide').showModal());
$('close-guide').addEventListener('click', () => $('guide').close());
$('guide').addEventListener('click', event => { if (event.target !== $('guide')) return; const box = $('guide').getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) $('guide').close(); });

setForm(DEFAULTS);
attempt(() => run(createExperiment(DEFAULTS)));
