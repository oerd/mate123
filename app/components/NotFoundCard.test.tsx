import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { LanguageProvider } from '../LanguageContext';
import { NotFoundCard } from './NotFoundCard';

describe('NotFoundCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('explains that a share link matches nothing and leads back to practice', () => {
    render(<NotFoundCard reason="unknownLink" />, { wrapper: LanguageProvider });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('This link doesn’t match any exercise set');
    expect(screen.getByRole('link', { name: 'Back to practice' }).getAttribute('href')).toBe('/');
    expect(screen.getByTestId('not-found').getAttribute('data-reason')).toBe('unknownLink');
  });

  it('says less about any other page that does not exist', () => {
    render(<NotFoundCard reason="pageNotFound" />, { wrapper: LanguageProvider });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Page not found');
    expect(screen.getByRole('link', { name: 'Back to practice' }).getAttribute('href')).toBe('/');
  });

  it('speaks the chosen language', () => {
    window.localStorage.setItem('math-practice:language', 'sq');
    render(<NotFoundCard reason="unknownLink" />, { wrapper: LanguageProvider });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Kjo lidhje nuk përputhet me asnjë ushtrim');
  });
});
