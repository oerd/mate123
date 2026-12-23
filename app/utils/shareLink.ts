import {
  ComparisonMode,
  Operation,
  RoundingNearest,
  TestParameters,
  allOperations,
  comparisonModeOptions,
  roundingAnswersOptions,
  roundingNearestOptions,
} from '../testParameters';
import { Preset, presets } from '../presets';
import { sanitizeParameters } from './mathLogic';

// A link leaves out whatever equals these values, so they are frozen: changing one would change what links already shared mean.
const LINK_DEFAULTS: TestParameters = {
  firstOperandMin: 1,
  firstOperandMax: 10,
  secondOperandMin: 1,
  secondOperandMax: 10,
  operations: ['addition', 'subtraction'],
  resultMax: null,
  numberOfResults: 6,
  sortResults: false,
  roundingNearest: [10],
  roundingAnswers: 2,
  roundingNumberLine: false,
  comparisonModes: ['numbers'],
};

const operationTokens: Record<Operation, string> = {
  addition: 'add',
  subtraction: 'sub',
  multiplication: 'multi',
  division: 'div',
  rounding: 'round',
  comparison: 'compare',
};

const comparisonModeTokens: Record<ComparisonMode, string> = {
  numbers: 'nums',
  sums: 'sums',
};

const sameList = <T>(a: T[], b: T[]) => a.length === b.length && a.every((item, index) => item === b[index]);

function rangeTokens(params: TestParameters): string[] {
  const first = [params.firstOperandMin, params.firstOperandMax];
  const second = [params.secondOperandMin, params.secondOperandMax];
  const defaultFirst = [LINK_DEFAULTS.firstOperandMin, LINK_DEFAULTS.firstOperandMax];
  const defaultSecond = [LINK_DEFAULTS.secondOperandMin, LINK_DEFAULTS.secondOperandMax];
  if (sameList(first, defaultFirst) && sameList(second, defaultSecond)) return [];
  return (sameList(first, second) ? first : [...first, ...second]).map(String);
}

function contentTokens(params: TestParameters): string[] {
  const tokens = [
    ...allOperations.filter((operation) => params.operations.includes(operation)).map((operation) => operationTokens[operation]),
    ...rangeTokens(params),
  ];
  if (params.resultMax !== null) tokens.push(`max${params.resultMax}`);
  if (params.operations.includes('rounding') && !sameList(params.roundingNearest, LINK_DEFAULTS.roundingNearest)) {
    tokens.push(...params.roundingNearest.map((nearest) => `to${nearest}`));
  }
  if (params.operations.includes('comparison') && !sameList(params.comparisonModes, LINK_DEFAULTS.comparisonModes)) {
    tokens.push(...params.comparisonModes.map((mode) => comparisonModeTokens[mode]));
  }
  return tokens;
}

function styleTokens(params: TestParameters): string[] {
  const tokens: string[] = [];
  if (params.numberOfResults !== LINK_DEFAULTS.numberOfResults) tokens.push(`n${params.numberOfResults}`);
  if (params.operations.includes('rounding')) {
    if (params.roundingAnswers !== LINK_DEFAULTS.roundingAnswers) tokens.push(`r${params.roundingAnswers}`);
    if (params.roundingNumberLine) tokens.push('line');
  }
  if (params.sortResults) tokens.push('sorted');
  return tokens;
}

const contentKey = (params: TestParameters) => contentTokens(params).join('-');

const presetParameters = (preset: Preset): TestParameters => ({ ...LINK_DEFAULTS, ...preset.content });

const presetsBySlug = new Map(presets.map((preset) => [preset.slug, preset]));
const presetsByContent = new Map(presets.map((preset) => [contentKey(presetParameters(preset)), preset]));
const longestSlug = Math.max(...presets.map((preset) => preset.slug.split('-').length));

export function findPreset(params: TestParameters): Preset | null {
  return presetsByContent.get(contentKey(sanitizeParameters(params))) ?? null;
}

export function encodeShareCode(params: TestParameters): string {
  const clean = sanitizeParameters(params);
  const preset = findPreset(clean);
  return [...(preset ? [preset.slug] : contentTokens(clean)), ...styleTokens(clean)].join('-');
}

function tokenize(raw: string): string[] {
  let text = raw;
  try {
    text = decodeURIComponent(raw);
  } catch {
    // a broken escape is read as the plain characters it is made of
  }
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

interface LinkStart {
  params: TestParameters;
  options: string[];
}

const isNumber = (token: string | undefined) => token !== undefined && /^\d+$/.test(token);

function readPreset(tokens: string[]): LinkStart | null {
  for (let length = Math.min(tokens.length, longestSlug); length > 0; length--) {
    const preset = presetsBySlug.get(tokens.slice(0, length).join('-'));
    // A number right after the name means it was the start of a range instead: multi-100-650 is 100 to 650, not multi-100.
    if (preset && !isNumber(tokens[length])) return { params: presetParameters(preset), options: tokens.slice(length) };
  }
  return null;
}

function readOperationsAndRanges(tokens: string[]): LinkStart | null {
  const operations: Operation[] = [];
  let index = 0;
  for (; index < tokens.length; index++) {
    const operation = allOperations.find((candidate) => operationTokens[candidate] === tokens[index]);
    if (!operation) break;
    operations.push(operation);
  }
  if (operations.length === 0) return null;

  const numbers: number[] = [];
  for (; isNumber(tokens[index]); index++) {
    numbers.push(Number(tokens[index]));
  }
  if (numbers.length !== 0 && numbers.length !== 2 && numbers.length !== 4) return null;

  const params: TestParameters = { ...LINK_DEFAULTS, operations };
  if (numbers.length > 0) {
    [params.firstOperandMin, params.firstOperandMax] = numbers;
    [params.secondOperandMin, params.secondOperandMax] = numbers.slice(-2);
  }
  return { params, options: tokens.slice(index) };
}

export function decodeShareCode(raw: string): TestParameters | null {
  const tokens = tokenize(raw);
  const start = readPreset(tokens) ?? readOperationsAndRanges(tokens);
  if (!start) return null;

  const { params, options } = start;
  const roundingNearest: RoundingNearest[] = [];
  const comparisonModes: ComparisonMode[] = [];

  // Tokens this version does not know are skipped, so a link made by a newer version still opens in an older, cached one.
  for (const token of options) {
    const [, word, digits] = /^([a-z]+)(\d*)$/.exec(token) ?? [];
    const value = Number(digits);
    if (word === 'max' && digits) params.resultMax = value;
    if (word === 'n' && digits) params.numberOfResults = value;
    if (word === 'to') roundingNearest.push(...roundingNearestOptions.filter((option) => option === value));
    if (word === 'r') params.roundingAnswers = roundingAnswersOptions.find((option) => option === value) ?? params.roundingAnswers;
    if (token === 'line') params.roundingNumberLine = true;
    if (token === 'sorted') params.sortResults = true;
    comparisonModes.push(...comparisonModeOptions.filter((mode) => comparisonModeTokens[mode] === token));
  }
  if (roundingNearest.length > 0) params.roundingNearest = roundingNearest;
  if (comparisonModes.length > 0) params.comparisonModes = comparisonModes;

  return sanitizeParameters(params);
}

export const SHARE_PATH = '/s/';

export const sharePath = (params: TestParameters) => `${SHARE_PATH}${encodeShareCode(params)}`;

export function readSharedPath(pathname: string): TestParameters | null {
  if (!pathname.startsWith(SHARE_PATH)) return null;
  const [segment, ...deeper] = pathname.slice(SHARE_PATH.length).split('/');
  return deeper.some(Boolean) ? null : decodeShareCode(segment);
}
