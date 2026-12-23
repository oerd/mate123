import { describe, it, expect } from 'vitest';
import { deserializeSettings, hasSettingsParams } from './settingsQueryString';

describe('legacy query-string links', () => {
  it('still reads a link shared before short links existed', () => {
    const shared = 'fm=1&fx=10&sm=1&sx=10&op=addition%2Csubtraction&nr=6&sr=0&rn=10&ra=2&rl=0&cm=numbers';

    expect(deserializeSettings(shared)).toEqual({
      firstOperandMin: 1,
      firstOperandMax: 10,
      secondOperandMin: 1,
      secondOperandMax: 10,
      operations: ['addition', 'subtraction'],
      numberOfResults: 6,
      sortResults: false,
      roundingNearest: [10],
      roundingAnswers: 2,
      roundingNumberLine: false,
      comparisonModes: ['numbers'],
    });
  });

  it('reads every setting an old link can carry', () => {
    const shared = '?fm=5&fx=50&sm=3&sx=25&op=multiplication,division,rounding,comparison&nr=4&sr=1&rn=10,1000&ra=4&rl=1&cm=numbers,sums';

    expect(deserializeSettings(shared)).toEqual({
      firstOperandMin: 5,
      firstOperandMax: 50,
      secondOperandMin: 3,
      secondOperandMax: 25,
      operations: ['multiplication', 'division', 'rounding', 'comparison'],
      numberOfResults: 4,
      sortResults: true,
      roundingNearest: [10, 1000],
      roundingAnswers: 4,
      roundingNumberLine: true,
      comparisonModes: ['numbers', 'sums'],
    });
  });

  it('reads the oldest links, which only carried seven parameters', () => {
    expect(deserializeSettings('fm=0&fx=0&sm=0&sx=0&op=division&nr=8&sr=1')).toEqual({
      firstOperandMin: 0,
      firstOperandMax: 0,
      secondOperandMin: 0,
      secondOperandMax: 0,
      operations: ['division'],
      numberOfResults: 8,
      sortResults: true,
    });
  });

  it('only returns the parameters that are present', () => {
    expect(deserializeSettings('nr=3&op=division')).toEqual({ operations: ['division'], numberOfResults: 3 });
  });

  it('drops operations it does not know', () => {
    expect(deserializeSettings('op=addition,invalid_op,subtraction').operations).toEqual(['addition', 'subtraction']);
    expect(deserializeSettings('op=foo,bar,baz').operations).toBeUndefined();
  });

  it('snaps the number of answers to an available option', () => {
    expect(deserializeSettings('nr=2').numberOfResults).toBe(2);
    expect(deserializeSettings('nr=5').numberOfResults).toBe(6);
    expect(deserializeSettings('nr=7').numberOfResults).toBe(8);
    expect(deserializeSettings('nr=100').numberOfResults).toBe(8);
  });

  it('survives values that are not numbers', () => {
    const result = deserializeSettings('fm=abc&fx=Infinity&sm=NaN&sx=&nr=xyz&sr=0');
    expect(result.sortResults).toBe(false);
    expect(result.numberOfResults).toBeDefined();
  });

  it('ignores invalid rounding and comparison values', () => {
    const result = deserializeSettings('rn=7&ra=9&cm=bogus');
    expect(result.roundingNearest).toBeUndefined();
    expect(result.roundingAnswers).toBeUndefined();
    expect(result.comparisonModes).toBeUndefined();
  });

  it('reads a single rounding target', () => {
    expect(deserializeSettings('rn=100').roundingNearest).toEqual([100]);
  });

  it('recognises a query string that carries settings', () => {
    expect(hasSettingsParams('?fm=1&fx=10')).toBe(true);
    expect(hasSettingsParams('?rn=10')).toBe(true);
    expect(hasSettingsParams('?cm=sums')).toBe(true);
  });

  it('leaves unrelated query strings alone', () => {
    expect(hasSettingsParams('')).toBe(false);
    expect(hasSettingsParams('?foo=bar')).toBe(false);
    expect(hasSettingsParams('foo=bar&baz=42&hello=world')).toBe(false);
  });
});
