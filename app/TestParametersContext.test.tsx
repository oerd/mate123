import { renderHook, act } from '@testing-library/react';
import { TestParametersProvider, useTestParameters } from './TestParametersContext';
import { describe, it, expect, beforeEach, vi } from 'vitest';

// We use the real JSDOM environment, so no manual mocks of localStorage or window.location.
// However, JSDOM's window.location.href/search are read-only-ish or hard to change via assignment in some setups,
// but window.history.pushState works.

describe('TestParametersContext', () => {
  beforeEach(() => {
    // Clear real localStorage
    window.localStorage.clear();
    // Reset URL
    window.history.pushState({}, '', '/');
  });

  it('provides default parameters initially', () => {
    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });

    expect(result.current.testParameters).toBeDefined();
    expect(result.current.testParameters.operations).toContain('addition');
    expect(result.current.loadedFromUrl).toBe(false);
  });

  it('updates parameters and saves to localStorage', () => {
    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });

    const newParams = {
      ...result.current.testParameters,
      numberOfResults: 8,
    };

    act(() => {
      result.current.setTestParameters(newParams);
    });

    expect(result.current.testParameters.numberOfResults).toBe(8);
    // Check real localStorage
    const stored = window.localStorage.getItem('math-practice:testParameters');
    expect(stored).toBeDefined();
    expect(JSON.parse(stored!)).toEqual(newParams);
  });

  it('loads parameters from localStorage on mount', () => {
    const savedParams = {
      firstOperandMin: 10,
      firstOperandMax: 20,
      secondOperandMin: 10,
      secondOperandMax: 20,
      operations: ['multiplication'],
      numberOfResults: 3,
      sortResults: true,
    };

    // Set real localStorage
    window.localStorage.setItem('math-practice:testParameters', JSON.stringify(savedParams));

    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });

    expect(result.current.testParameters).toMatchObject(savedParams);
    expect(result.current.testParameters.roundingNearest).toEqual([10]);
    expect(result.current.testParameters.comparisonModes).toEqual(['numbers']);
  });

  it('prioritizes URL parameters over defaults/localStorage', () => {
    // Use real history API to simulate URL
    window.history.pushState({}, '', '/?nr=3&op=division');

    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });

    expect(result.current.testParameters.numberOfResults).toBe(3);
    expect(result.current.testParameters.operations).toEqual(['division']);
    expect(result.current.loadedFromUrl).toBe(true);
    
    // Check if URL was cleaned (app calls window.history.replaceState)
    // Note: Since we are in JSDOM, we can check if the current location.search is empty?
    // The implementation calls: window.history.replaceState({}, document.title, window.location.pathname);
    // So we expect window.location.search to be empty now.
    expect(window.location.search).toBe('');
  });

  it('opens a preset from a short link and tidies the address bar', () => {
    window.localStorage.setItem('math-practice:testParameters', JSON.stringify({ operations: ['division'], numberOfResults: 3 }));
    window.history.pushState({}, '', '/s/multi-100');

    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });

    expect(result.current.testParameters).toEqual({
      firstOperandMin: 1,
      firstOperandMax: 10,
      secondOperandMin: 1,
      secondOperandMax: 10,
      operations: ['multiplication'],
      resultMax: null,
      numberOfResults: 6,
      sortResults: false,
      roundingNearest: [10],
      roundingAnswers: 2,
      roundingNumberLine: false,
      comparisonModes: ['numbers'],
    });
    expect(result.current.loadedFromUrl).toBe(true);
    expect(window.location.pathname).toBe('/');
    expect(JSON.parse(window.localStorage.getItem('math-practice:testParameters')!)).toEqual(result.current.testParameters);
  });

  it('opens hand-made settings from a short link', () => {
    window.history.pushState({}, '', '/s/add-sub-1-20-max20-n4-sorted');

    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });

    expect(result.current.testParameters).toMatchObject({
      operations: ['addition', 'subtraction'],
      firstOperandMax: 20,
      secondOperandMax: 20,
      resultMax: 20,
      numberOfResults: 4,
      sortResults: true,
    });
    expect(window.location.pathname).toBe('/');
  });

  it.each(['/settings', '/multi-100', '/s/multi-100/step-2', '/u/multi-100'])(
    'keeps saved settings and the address at %s, which is not a share link',
    (path) => {
      window.localStorage.setItem('math-practice:testParameters', JSON.stringify({ operations: ['division'], numberOfResults: 3 }));
      window.history.pushState({}, '', path);

      const { result } = renderHook(() => useTestParameters(), {
        wrapper: TestParametersProvider,
      });

      expect(result.current.testParameters.operations).toEqual(['division']);
      expect(result.current.loadedFromUrl).toBe(false);
      expect(window.location.pathname).toBe(path);
    }
  );

  it('still opens a link shared in the old query-string format', () => {
    window.history.pushState({}, '', '/?fm=1&fx=50&sm=1&sx=50&op=addition%2Csubtraction&nr=4&sr=1&rn=10&ra=2&rl=0&cm=numbers');

    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });

    expect(result.current.testParameters).toMatchObject({
      operations: ['addition', 'subtraction'],
      firstOperandMax: 50,
      secondOperandMax: 50,
      resultMax: null,
      numberOfResults: 4,
      sortResults: true,
    });
    expect(result.current.loadedFromUrl).toBe(true);
    expect(window.location.search).toBe('');
  });

  it('applies a link even when it cannot be saved', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    window.history.pushState({}, '', '/s/div-100');

    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });
    setItem.mockRestore();

    expect(result.current.testParameters.operations).toEqual(['division']);
    expect(result.current.testParameters.resultMax).toBe(10);
  });

  it('fills in defaults for settings saved before rounding and comparison existed', () => {
    window.localStorage.setItem('math-practice:testParameters', JSON.stringify({
      firstOperandMin: 2,
      firstOperandMax: 20,
      secondOperandMin: 1,
      secondOperandMax: 10,
      operations: ['multiplication'],
      numberOfResults: 4,
      sortResults: true,
    }));

    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });

    expect(result.current.testParameters.firstOperandMax).toBe(20);
    expect(result.current.testParameters.roundingNearest).toEqual([10]);
    expect(result.current.testParameters.roundingAnswers).toBe(2);
    expect(result.current.testParameters.roundingNumberLine).toBe(false);
    expect(result.current.testParameters.comparisonModes).toEqual(['numbers']);
    expect(result.current.testParameters.resultMax).toBeNull();
  });

  it('keeps the new parameters and reports saveFailed when localStorage rejects the write', () => {
    const { result } = renderHook(() => useTestParameters(), {
      wrapper: TestParametersProvider,
    });
    expect(result.current.saveFailed).toBe(false);

    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    act(() => {
      result.current.setTestParameters({ ...result.current.testParameters, numberOfResults: 8 });
    });

    expect(result.current.testParameters.numberOfResults).toBe(8);
    expect(result.current.saveFailed).toBe(true);
    setItem.mockRestore();

    act(() => {
      result.current.setTestParameters({ ...result.current.testParameters, numberOfResults: 4 });
    });

    expect(result.current.saveFailed).toBe(false);
    expect(JSON.parse(window.localStorage.getItem('math-practice:testParameters')!).numberOfResults).toBe(4);
  });
});
