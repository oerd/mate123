import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { LanguageProvider } from '../LanguageContext';
import { UnknownLink } from './UnknownLink';

describe('UnknownLink', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('explains that the link matches nothing and leads back to practice', () => {
    render(<UnknownLink />, { wrapper: LanguageProvider });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('This link doesn’t match any exercise set');
    const back = screen.getByRole('link', { name: 'Back to practice' });
    expect(back.getAttribute('href')).toBe('/');
  });

  it('speaks the chosen language', () => {
    window.localStorage.setItem('math-practice:language', 'sq');
    render(<UnknownLink />, { wrapper: LanguageProvider });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Kjo lidhje nuk përputhet me asnjë ushtrim');
  });
});
