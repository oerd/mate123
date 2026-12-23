import { Operation, TestParameters } from './testParameters';

export type ExerciseContent = Pick<
  TestParameters,
  | 'operations'
  | 'firstOperandMin'
  | 'firstOperandMax'
  | 'secondOperandMin'
  | 'secondOperandMax'
  | 'resultMax'
  | 'roundingNearest'
  | 'comparisonModes'
>;

export interface PresetExample {
  operation: Operation;
  first: number;
  second: number;
}

export interface Preset {
  slug: string;
  label: string;
  example: PresetExample;
  content: ExerciseContent;
}

const content = (
  operations: Operation[],
  first: [number, number],
  second: [number, number],
  rest: Partial<ExerciseContent> = {}
): ExerciseContent => ({
  operations,
  firstOperandMin: first[0],
  firstOperandMax: first[1],
  secondOperandMin: second[0],
  secondOperandMax: second[1],
  resultMax: null,
  roundingNearest: [10],
  comparisonModes: ['numbers'],
  ...rest,
});

export const presets: Preset[] = [
  {
    slug: 'add-sub-50',
    label: '50',
    example: { operation: 'addition', first: 23, second: 19 },
    content: content(['addition', 'subtraction'], [1, 50], [1, 50], { resultMax: 50 }),
  },
  {
    slug: 'add-sub-100',
    label: '100',
    example: { operation: 'subtraction', first: 84, second: 27 },
    content: content(['addition', 'subtraction'], [1, 100], [1, 100], { resultMax: 100 }),
  },
  {
    slug: 'add-sub-1000',
    label: '1000',
    example: { operation: 'addition', first: 365, second: 480 },
    content: content(['addition', 'subtraction'], [1, 1000], [1, 1000], { resultMax: 1000 }),
  },
  {
    slug: 'multi-100',
    label: '100',
    example: { operation: 'multiplication', first: 4, second: 7 },
    content: content(['multiplication'], [1, 10], [1, 10]),
  },
  {
    slug: 'multi-6789',
    label: '6·7·8·9',
    example: { operation: 'multiplication', first: 7, second: 8 },
    content: content(['multiplication'], [2, 9], [6, 9]),
  },
  {
    slug: 'div-100',
    label: '100',
    example: { operation: 'division', first: 56, second: 8 },
    content: content(['division'], [1, 100], [1, 10], { resultMax: 10 }),
  },
  {
    slug: 'multi-1000',
    label: '1000',
    example: { operation: 'multiplication', first: 6, second: 34 },
    content: content(['multiplication'], [2, 9], [11, 99]),
  },
  {
    slug: 'div-1000',
    label: '1000',
    example: { operation: 'division', first: 504, second: 8 },
    content: content(['division'], [100, 1000], [2, 9]),
  },
  {
    slug: 'round-1000',
    label: '1000',
    example: { operation: 'rounding', first: 347, second: 100 },
    content: content(['rounding'], [101, 999], [1, 10], { roundingNearest: [10, 100] }),
  },
  {
    slug: 'compare-1000',
    label: '1000',
    example: { operation: 'comparison', first: 347, second: 512 },
    content: content(['comparison'], [100, 999], [100, 999]),
  },
];

const exampleSigns: Record<Exclude<Operation, 'rounding' | 'comparison'>, string> = {
  addition: '+',
  subtraction: '−',
  multiplication: '×',
  division: '÷',
};

export function formatExample({ operation, first, second }: PresetExample): string {
  if (operation === 'rounding') return `${first} ≈ ${Math.round(first / second) * second}`;
  if (operation === 'comparison') return `${first} ${first < second ? '<' : first > second ? '>' : '='} ${second}`;
  return `${first} ${exampleSigns[operation]} ${second}`;
}
