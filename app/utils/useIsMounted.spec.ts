import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useIsMounted } from './useIsMounted';

describe('useIsMounted', () => {
  it('is true in the browser', () => {
    expect(renderHook(() => useIsMounted()).result.current).toBe(true);
  });

  it('is false while rendering on the server', () => {
    const Probe = () => createElement('span', null, String(useIsMounted()));
    expect(renderToString(createElement(Probe))).toContain('false');
  });
});
