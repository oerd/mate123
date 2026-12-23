import { Operation, TestParameters } from './testParameters';

type ExerciseContent = Pick<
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

export interface Preset {
  slug: string;
  label: string;
  example: string;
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
    example: '23 + 19',
    content: content(['addition', 'subtraction'], [1, 50], [1, 50], { resultMax: 50 }),
  },
  {
    slug: 'add-sub-100',
    label: '100',
    example: '84 − 27',
    content: content(['addition', 'subtraction'], [1, 100], [1, 100], { resultMax: 100 }),
  },
  {
    slug: 'add-sub-1000',
    label: '1000',
    example: '365 + 480',
    content: content(['addition', 'subtraction'], [1, 1000], [1, 1000], { resultMax: 1000 }),
  },
  {
    slug: 'multi-100',
    label: '100',
    example: '4 × 7',
    content: content(['multiplication'], [1, 10], [1, 10]),
  },
  {
    slug: 'multi-6789',
    label: '6·7·8·9',
    example: '7 × 8',
    content: content(['multiplication'], [2, 9], [6, 9]),
  },
  {
    slug: 'div-100',
    label: '100',
    example: '56 ÷ 8',
    content: content(['division'], [1, 100], [1, 10], { resultMax: 10 }),
  },
  {
    slug: 'multi-1000',
    label: '1000',
    example: '6 × 34',
    content: content(['multiplication'], [2, 9], [11, 99]),
  },
  {
    slug: 'div-1000',
    label: '1000',
    example: '504 ÷ 8',
    content: content(['division'], [100, 1000], [2, 9]),
  },
  {
    slug: 'round-1000',
    label: '1000',
    example: '347 ≈ 300',
    content: content(['rounding'], [101, 999], [1, 10], { roundingNearest: [10, 100] }),
  },
  {
    slug: 'compare-1000',
    label: '1000',
    example: '347 < 512',
    content: content(['comparison'], [100, 999], [100, 999]),
  },
];
