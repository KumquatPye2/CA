export const LIMITS = Object.freeze({ width: 512, generations: 2000 });
export const DEFAULTS = Object.freeze({ version: 1, rule: 110, width: 250, generations: 250, boundary: 'fixed', pattern: 'right', seed: 42 });

export function integer(value, min, max, label) {
  const parsed = Number(value);
  if (!['number', 'string'].includes(typeof value) || String(value).trim() === '' || !Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${label} must be a whole number from ${min} to ${max}.`);
  }
  return parsed;
}

export function validateSettings(value) {
  if (!value || value.version !== 1) throw new Error('Choose a version 1 Cellular Lab experiment.');
  const rule = integer(value.rule, 0, 255, 'Rule');
  const width = integer(value.width, 3, LIMITS.width, 'Cells per row');
  const generations = integer(value.generations, 1, LIMITS.generations, 'Generations');
  const seed = integer(value.seed, 0, 4294967295, 'Random seed');
  if (!['fixed', 'wrap', 'zero'].includes(value.boundary)) throw new Error('Choose held edges, wraparound, or outside-off boundaries.');
  if (!['right', 'center', 'random', 'custom'].includes(value.pattern)) throw new Error('Choose a supported initial pattern.');
  return { version: 1, rule, width, generations, boundary: value.boundary, pattern: value.pattern, seed };
}

function validateRow(value, width) {
  if (!Array.isArray(value) || value.length !== width || !value.every(cell => cell === 0 || cell === 1)) throw new Error(`The initial row must contain exactly ${width} binary cells (0 or 1).`);
  return [...value];
}

export function randomFromSeed(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function createExperiment(value) {
  const config = validateSettings(value);
  let initialState = Array(config.width).fill(0);
  if (config.pattern === 'right') initialState[config.width - 1] = 1;
  if (config.pattern === 'center') initialState[Math.floor(config.width / 2)] = 1;
  if (config.pattern === 'random') {
    const random = randomFromSeed(config.seed);
    initialState = initialState.map(() => random() < .5 ? 0 : 1);
  }
  if (config.pattern === 'custom') initialState = validateRow(value.initialState, config.width);
  return { ...config, initialState };
}

export function validateExperiment(value) {
  const config = validateSettings(value);
  return { ...config, initialState: validateRow(value.initialState, config.width) };
}

// A neighborhood (left, center, right) is a three-bit number. Its rule bit is
// the next center value: Wolfram ordering 111 through 000 reads bits 7 to 0.
export function ruleOutput(rule, left, center, right) {
  return (rule >> ((left << 2) | (center << 1) | right)) & 1;
}

export function nextRow(row, rule, boundary) {
  const output = Uint8Array.from(row);
  const width = row.length;
  const start = boundary === 'fixed' ? 1 : 0;
  const end = boundary === 'fixed' ? width - 1 : width;
  for (let index = start; index < end; index++) {
    const left = index > 0 ? row[index - 1] : boundary === 'wrap' ? row[width - 1] : 0;
    const right = index < width - 1 ? row[index + 1] : boundary === 'wrap' ? row[0] : 0;
    output[index] = ruleOutput(rule, left, row[index], right);
  }
  return output;
}

export function simulate(value) {
  const config = validateExperiment(value);
  const history = [Uint8Array.from(config.initialState)];
  for (let generation = 1; generation < config.generations; generation++) history.push(nextRow(history.at(-1), config.rule, config.boundary));
  return history;
}

export function toCSV(history) {
  return [`generation,${Array.from(history[0], (_, index) => `cell_${index}`).join(',')}`,
    ...history.map((row, index) => `${index},${row.join(',')}`)].join('\n') + '\n';
}

export function preset(rule) {
  const settings = { ...DEFAULTS, rule, pattern: 'center', boundary: 'zero' };
  if (rule === 110) return { ...DEFAULTS };
  if (rule === 184) return { ...settings, pattern: 'random', boundary: 'wrap' };
  return settings;
}
