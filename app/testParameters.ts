export type Operation = 'addition' | 'subtraction' | 'multiplication' | 'division' | 'rounding' | 'comparison';
export const allOperations: Operation[] = ['addition', 'subtraction', 'multiplication', 'division', 'rounding', 'comparison'];

export function operationLookup(operation: Operation): string {
  switch (operation) {
    case 'addition':
      return '+';
    case 'subtraction':
      return '-';
    case 'multiplication':
      return '×';
    case 'division':
      return '÷';
    case 'rounding':
      return '≈';
    case 'comparison':
      return '<=>';
    default:
      return '+';
  }
}

export type NumberOfResults = 2 | 3 | 4 | 6 | 8;
export const numberOfResultsOptions: NumberOfResults[] = [2, 3, 4, 6, 8];
export type RoundingNearest = 10 | 100 | 1000;
export const roundingNearestOptions: RoundingNearest[] = [10, 100, 1000];
export type RoundingAnswers = 2 | 4;
export const roundingAnswersOptions: RoundingAnswers[] = [2, 4];
export type ComparisonMode = 'numbers' | 'sums';
export const comparisonModeOptions: ComparisonMode[] = ['numbers', 'sums'];

export const OPERAND_LIMIT = 1000;
export const RESULT_LIMIT = OPERAND_LIMIT * OPERAND_LIMIT;

export interface TestParameters {
  firstOperandMin: number;
  firstOperandMax: number;
  secondOperandMin: number;
  secondOperandMax: number;
  operations: Operation[];
  resultMax: number | null;
  numberOfResults: number;
  sortResults: boolean;
  roundingNearest: RoundingNearest[];
  roundingAnswers: RoundingAnswers;
  roundingNumberLine: boolean;
  comparisonModes: ComparisonMode[];
}

export const defaultTestParameters: TestParameters = {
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
  comparisonModes: ['numbers']
};
