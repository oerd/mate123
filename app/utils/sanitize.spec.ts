import { describe, it, expect } from 'vitest';
import { sanitizeParameters } from './mathLogic';
import { TestParameters } from '../TestParametersContext';

describe('sanitizeParameters', () => {
  const validParams: TestParameters = {
    firstOperandMin: 1,
    firstOperandMax: 10,
    secondOperandMin: 1,
    secondOperandMax: 10,
    operations: ['addition'],
    resultMax: null,
    numberOfResults: 4,
    sortResults: false,
    roundingNearest: [10],
    roundingAnswers: 2,
    roundingNumberLine: false,
    comparisonModes: ['numbers'],
  };

  it('passes through valid parameters unchanged', () => {
    expect(sanitizeParameters(validParams)).toEqual(validParams);
  });

  it('swaps min/max when min > max', () => {
    const result = sanitizeParameters({
      ...validParams,
      firstOperandMin: 20,
      firstOperandMax: 5,
    });
    expect(result.firstOperandMin).toBe(5);
    expect(result.firstOperandMax).toBe(20);
  });

  it('swaps second operand min/max when inverted', () => {
    const result = sanitizeParameters({
      ...validParams,
      secondOperandMin: 50,
      secondOperandMax: 10,
    });
    expect(result.secondOperandMin).toBe(10);
    expect(result.secondOperandMax).toBe(50);
  });

  it('clamps operand values to 0-1000', () => {
    const result = sanitizeParameters({
      ...validParams,
      firstOperandMin: -5,
      firstOperandMax: 2000,
    });
    expect(result.firstOperandMin).toBe(0);
    expect(result.firstOperandMax).toBe(1000);
  });

  it('handles NaN operand values by falling back to 0', () => {
    const result = sanitizeParameters({
      ...validParams,
      firstOperandMin: NaN,
      firstOperandMax: 10,
    });
    expect(result.firstOperandMin).toBe(0);
    expect(result.firstOperandMax).toBe(10);
  });

  it('handles Infinity operand values by falling back to 0', () => {
    const result = sanitizeParameters({
      ...validParams,
      secondOperandMin: 1,
      secondOperandMax: Infinity,
    });
    expect(result.secondOperandMin).toBe(0);
    expect(result.secondOperandMax).toBe(1);
  });

  it('clamps numberOfResults between 2 and 8', () => {
    expect(sanitizeParameters({ ...validParams, numberOfResults: 0 }).numberOfResults).toBe(2);
    expect(sanitizeParameters({ ...validParams, numberOfResults: 1 }).numberOfResults).toBe(2);
    expect(sanitizeParameters({ ...validParams, numberOfResults: 20 }).numberOfResults).toBe(8);
    expect(sanitizeParameters({ ...validParams, numberOfResults: NaN }).numberOfResults).toBe(2);
  });

  it('filters out invalid operations', () => {
    const result = sanitizeParameters({
      ...validParams,
      operations: ['addition', 'bogus' as never, 'subtraction'],
    });
    expect(result.operations).toEqual(['addition', 'subtraction']);
  });

  it('falls back to addition when all operations are invalid', () => {
    const result = sanitizeParameters({
      ...validParams,
      operations: ['bogus' as never],
    });
    expect(result.operations).toEqual(['addition']);
  });

  it('falls back to addition when operations array is empty', () => {
    const result = sanitizeParameters({
      ...validParams,
      operations: [],
    });
    expect(result.operations).toEqual(['addition']);
  });

  it('coerces sortResults to boolean', () => {
    expect(sanitizeParameters({ ...validParams, sortResults: true }).sortResults).toBe(true);
    expect(sanitizeParameters({ ...validParams, sortResults: false }).sortResults).toBe(false);
  });

  it('falls back to defaults for invalid rounding and comparison settings', () => {
    const result = sanitizeParameters({
      ...validParams,
      roundingNearest: 7 as unknown as TestParameters['roundingNearest'],
      roundingAnswers: 3 as unknown as TestParameters['roundingAnswers'],
      comparisonModes: ['nope'] as unknown as TestParameters['comparisonModes'],
    });
    expect(result.roundingNearest).toEqual([10]);
    expect(result.roundingAnswers).toBe(2);
    expect(result.comparisonModes).toEqual(['numbers']);
  });

  it('accepts a legacy single rounding target', () => {
    const result = sanitizeParameters({
      ...validParams,
      roundingNearest: 100 as unknown as TestParameters['roundingNearest'],
    });
    expect(result.roundingNearest).toEqual([100]);
  });

  it('keeps valid rounding and comparison settings', () => {
    const result = sanitizeParameters({
      ...validParams,
      roundingNearest: [1000, 10],
      roundingAnswers: 4,
      roundingNumberLine: true,
      comparisonModes: ['sums', 'numbers'],
    });
    expect(result.roundingNearest).toEqual([10, 1000]);
    expect(result.roundingAnswers).toBe(4);
    expect(result.roundingNumberLine).toBe(true);
    expect(result.comparisonModes).toEqual(['numbers', 'sums']);
  });

  it('keeps a valid largest result', () => {
    expect(sanitizeParameters({ ...validParams, resultMax: 50 }).resultMax).toBe(50);
    expect(sanitizeParameters({ ...validParams, resultMax: 49.6 }).resultMax).toBe(50);
  });

  it('treats a missing or unusable largest result as no limit', () => {
    const saved: Partial<TestParameters> = { ...validParams };
    delete saved.resultMax;
    expect(sanitizeParameters(saved as TestParameters).resultMax).toBeNull();
    for (const value of [0, -5, NaN, Infinity, '50', undefined]) {
      expect(sanitizeParameters({ ...validParams, resultMax: value as unknown as number }).resultMax).toBeNull();
    }
  });

  it('caps the largest result at the biggest product the operands allow', () => {
    expect(sanitizeParameters({ ...validParams, resultMax: 5_000_000 }).resultMax).toBe(1_000_000);
  });
});
