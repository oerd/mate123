'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';

import { TestParameters, defaultTestParameters } from './testParameters';

export {
  allOperations,
  operationLookup,
  numberOfResultsOptions,
  roundingNearestOptions,
  roundingAnswersOptions,
  comparisonModeOptions,
  defaultTestParameters,
} from './testParameters';
export type {
  Operation,
  NumberOfResults,
  RoundingNearest,
  RoundingAnswers,
  ComparisonMode,
  TestParameters,
} from './testParameters';

interface TestParametersContextType {
  testParameters: TestParameters;
  setTestParameters: (params: TestParameters) => void;
  loadedFromUrl: boolean;
  saveFailed: boolean;
}

const TestParametersContext = createContext<TestParametersContextType | undefined>(undefined);

import { deserializeSettings, hasSettingsParams } from './utils/settingsQueryString';
import { readSharedPath } from './utils/shareLink';
import { sanitizeParameters } from './utils/mathLogic';

type LinkSource = 'path' | 'query' | null;

function readSharedLink(): { params: TestParameters; source: LinkSource } | null {
  const fromPath = readSharedPath(window.location.pathname);
  if (fromPath) return { params: fromPath, source: 'path' };

  const queryString = window.location.search;
  if (!hasSettingsParams(queryString)) return null;
  return {
    params: sanitizeParameters({ ...defaultTestParameters, ...deserializeSettings(queryString) }),
    source: 'query',
  };
}

function getInitialTestParameters(): { params: TestParameters; source: LinkSource } {
  if (typeof window === 'undefined') return { params: defaultTestParameters, source: null };

  const shared = readSharedLink();
  if (shared) {
    try {
      localStorage.setItem('math-practice:testParameters', JSON.stringify(shared.params));
    } catch {
      // the link still applies for this visit
    }
    return shared;
  }

  const savedParams = localStorage.getItem('math-practice:testParameters');
  if (savedParams) {
    try {
      return { params: sanitizeParameters({ ...defaultTestParameters, ...JSON.parse(savedParams) }), source: null };
    } catch {
      // ignore corrupt data
    }
  }
  return { params: defaultTestParameters, source: null };
}

export function TestParametersProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [initial] = useState(getInitialTestParameters);
  const [testParameters, setTestParametersState] = useState<TestParameters>(initial.params);
  const [loadedFromUrl, setLoadedFromUrl] = useState<boolean>(initial.source !== null);
  const [saveFailed, setSaveFailed] = useState<boolean>(false);

  useEffect(() => {
    if (initial.source === null) return;
    window.history.replaceState({}, document.title, initial.source === 'path' ? '/' : window.location.pathname);
  }, [initial.source]);

  const setTestParameters = useCallback((newParams: TestParameters) => {
    setTestParametersState(newParams);
    setLoadedFromUrl(false); // Reset the flag when user manually saves settings
    try {
      localStorage.setItem('math-practice:testParameters', JSON.stringify(newParams));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, []);

  const contextValue = useMemo(() => ({
    testParameters,
    setTestParameters,
    loadedFromUrl,
    saveFailed
  }), [testParameters, setTestParameters, loadedFromUrl, saveFailed]);

  return (
    <TestParametersContext.Provider value={contextValue}>
      {children}
    </TestParametersContext.Provider>
  );
}

export function useTestParameters() {
  const context = useContext(TestParametersContext);
  if (context === undefined) {
    throw new Error('useTestParameters must be used within a TestParametersProvider');
  }
  return context;
}
