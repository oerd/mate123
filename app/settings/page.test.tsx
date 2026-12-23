import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ThemeProvider } from '../ThemeContext';
import { LanguageProvider } from '../LanguageContext';
import { TestParametersProvider } from '../TestParametersContext';
import Settings from './page';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <ThemeProvider>
    <LanguageProvider>
      <TestParametersProvider>
        {children}
      </TestParametersProvider>
    </LanguageProvider>
  </ThemeProvider>
);

describe('Settings Page', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('renders all sections (language, teacher settings)', () => {
    render(<Settings />, { wrapper: Wrapper });

    expect(screen.getByText('Language Settings')).toBeDefined();
    expect(screen.getByText('Teacher Settings')).toBeDefined();
  });

  it('leaves the frame empty on the server, so saved settings never have to match server markup', () => {
    const html = renderToString(<Wrapper><Settings /></Wrapper>);

    expect(html).toContain('bg-neo-pink');
    expect(html).not.toContain('settings-header');
    expect(html).not.toContain('<button');
  });

  it('does not apply the interactive press effect to the settings overlay', () => {
    const { container } = render(<Settings />, { wrapper: Wrapper });

    const overlay = container.firstElementChild as HTMLElement;
    expect(overlay.className).toContain('shadow-hard');
    expect(overlay.className).not.toContain('box-shadow-hard');
  });

  it('uses only theme tokens, no leftover Catppuccin classes', () => {
    const { container } = render(<Settings />, { wrapper: Wrapper });
    expect(container.innerHTML).not.toMatch(/ctp-/);
  });

  it('highlights the active language chip in the shared selected color', () => {
    render(<Settings />, { wrapper: Wrapper });
    const english = screen.getByRole('button', { name: 'English' });
    expect(english.getAttribute('aria-pressed')).toBe('true');
    expect(english.className).toContain('bg-neo-orange');
    fireEvent.click(screen.getByRole('button', { name: 'Deutsch' }));
    expect(screen.getByRole('button', { name: 'Deutsch' }).className).toContain('bg-neo-orange');
  });

  it('marks selected operations without the animated overlay', () => {
    const { container } = render(<Settings />, { wrapper: Wrapper });

    const addition = screen.getByTitle(/addition/i);
    expect(addition.getAttribute('aria-pressed')).toBe('true');
    expect(addition.className).toContain('bg-neo-orange');
    expect(container.querySelector('button[title] > div')).toBeNull();
  });

  it('switches theme and persists the choice', () => {
    render(<Settings />, { wrapper: Wrapper });

    const dark = screen.getByRole('button', { name: 'Dark' });
    const system = screen.getByRole('button', { name: 'System' });
    expect(system.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(dark);

    expect(dark.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem('math-practice:themeMode')).toBe('dark');
  });

  it('cannot reduce operations below 1', () => {
    window.localStorage.setItem(
      'math-practice:testParameters',
      JSON.stringify({
        firstOperandMin: 1,
        firstOperandMax: 10,
        secondOperandMin: 1,
        secondOperandMax: 10,
        operations: ['addition'],
        numberOfResults: 6,
        sortResults: false,
      })
    );

    render(<Settings />, { wrapper: Wrapper });

    const additionButton = screen.getByTitle('Addition');
    fireEvent.click(additionButton);

    expect(additionButton.getAttribute('aria-pressed')).toBe('true');
  });

  it('saves every change to localStorage without a save button', () => {
    render(<Settings />, { wrapper: Wrapper });

    expect(screen.queryByText('Save Settings')).toBeNull();
    expect(window.localStorage.getItem('math-practice:testParameters')).toBeNull();

    fireEvent.click(screen.getByTitle('Multiplication'));

    const parsed = JSON.parse(window.localStorage.getItem('math-practice:testParameters')!);
    expect(parsed.operations).toEqual(['addition', 'subtraction', 'multiplication']);
    expect(parsed.numberOfResults).toBe(6);
    expect(parsed.sortResults).toBe(false);
  });

  it('number of results chips work', () => {
    render(<Settings />, { wrapper: Wrapper });

    const group = screen.getByRole('group', { name: 'Number of Answers' });
    const six = within(group).getByRole('button', { name: '6' });
    expect(six.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(within(group).getByRole('button', { name: '4' }));

    const stored = window.localStorage.getItem('math-practice:testParameters');
    const parsed = JSON.parse(stored!);
    expect(parsed.numberOfResults).toBe(4);
  });

  it('sort results toggle works', () => {
    render(<Settings />, { wrapper: Wrapper });

    const toggle = screen.getByRole('checkbox');
    expect(toggle).toBeDefined();

    fireEvent.click(toggle);

    const stored = window.localStorage.getItem('math-practice:testParameters');
    const parsed = JSON.parse(stored!);
    expect(parsed.sortResults).toBe(true);
  });

  it('shows rounding and comparison settings only when those operations are selected', () => {
    render(<Settings />, { wrapper: Wrapper });

    expect(screen.queryByTestId('rounding-settings')).toBeNull();
    expect(screen.queryByTestId('comparison-settings')).toBeNull();

    fireEvent.click(screen.getByTitle('Rounding'));
    expect(screen.getByTestId('rounding-settings')).toBeDefined();

    fireEvent.click(screen.getByTitle('Comparison'));
    expect(screen.getByTestId('comparison-settings')).toBeDefined();
  });

  it('saves rounding and comparison settings', () => {
    render(<Settings />, { wrapper: Wrapper });

    fireEvent.click(screen.getByTitle('Rounding'));
    fireEvent.click(screen.getByTitle('Comparison'));
    fireEvent.click(screen.getByRole('button', { name: '100' }));
    fireEvent.click(screen.getByRole('button', { name: '4 · with distractors' }));
    fireEvent.click(screen.getByLabelText('Show the number line'));
    fireEvent.click(screen.getByRole('button', { name: 'Sums' }));

    const stored = JSON.parse(window.localStorage.getItem('math-practice:testParameters') ?? '{}');
    expect(stored.operations).toEqual(['addition', 'subtraction', 'rounding', 'comparison']);
    expect(stored.roundingNearest).toEqual([10, 100]);
    expect(stored.roundingAnswers).toBe(4);
    expect(stored.roundingNumberLine).toBe(true);
    expect(stored.comparisonModes).toEqual(['numbers', 'sums']);
  });

  it('allows selecting multiple rounding targets but keeps at least one', () => {
    render(<Settings />, { wrapper: Wrapper });

    fireEvent.click(screen.getByTitle('Rounding'));
    const ten = screen.getByRole('button', { name: '10' });
    const thousand = screen.getByRole('button', { name: '1000' });
    expect(ten.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(ten);
    expect(ten.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(thousand);
    expect(thousand.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(ten);
    expect(ten.getAttribute('aria-pressed')).toBe('false');
    const stored = JSON.parse(window.localStorage.getItem('math-practice:testParameters') ?? '{}');
    expect(stored.roundingNearest).toEqual([1000]);
  });

  it('reflects toggle switch state on the checkbox', () => {
    render(<Settings />, { wrapper: Wrapper });

    const sort = screen.getByLabelText('Randomize answer options') as HTMLInputElement;
    expect(sort.checked).toBe(false);
    fireEvent.click(sort);
    expect(sort.checked).toBe(true);
    expect(screen.getByLabelText('Sort answer options from smallest to largest')).toBe(sort);
    expect(sort.nextElementSibling?.className).toContain('peer-checked:bg-neo-green');
  });

  it('keeps at least one comparison mode selected', () => {
    render(<Settings />, { wrapper: Wrapper });

    fireEvent.click(screen.getByTitle('Comparison'));
    const numbers = screen.getByRole('button', { name: 'Numbers' });
    expect(numbers.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(numbers);
    expect(numbers.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Sums' }));
    fireEvent.click(numbers);
    expect(numbers.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Sums' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the autosave status and turns it red when settings cannot be stored', () => {
    render(<Settings />, { wrapper: Wrapper });

    const status = screen.getByTestId('autosave-status');
    expect(status.getAttribute('data-status')).toBe('success');
    expect(status.textContent).toContain('Saved automatically');

    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    fireEvent.click(screen.getByTitle('Multiplication'));

    expect(status.getAttribute('data-status')).toBe('error');
    expect(status.className).toContain('bg-neo-red');
    expect(status.textContent).toContain('Save failed');
    setItem.mockRestore();

    fireEvent.click(screen.getByTitle('Division'));
    expect(status.getAttribute('data-status')).toBe('success');
    const parsed = JSON.parse(window.localStorage.getItem('math-practice:testParameters')!);
    expect(parsed.operations).toContain('division');
  });

  it('turns share green on copy and back to blue after a change', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Settings />, { wrapper: Wrapper });

    const share = screen.getByText('Share Settings').closest('button')!;
    expect(share.className).toContain('bg-neo-blue');

    fireEvent.click(share);
    await waitFor(() => expect(share.getAttribute('data-status')).toBe('success'));
    expect(share.className).toContain('bg-neo-green');
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/s/add-sub`);

    fireEvent.click(screen.getByLabelText('Randomize answer options'));
    expect(share.getAttribute('data-status')).toBe('idle');
    expect(share.className).toContain('bg-neo-blue');
  });

  it('opens the native share sheet when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Settings />, { wrapper: Wrapper });

    const button = screen.getByText('Share Settings').closest('button')!;
    fireEvent.click(button);

    await waitFor(() => expect(button.getAttribute('data-status')).toBe('success'));
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: `${window.location.origin}/s/add-sub` }));
    expect(writeText).not.toHaveBeenCalled();
    expect(button.textContent).toContain('Shared!');
    Reflect.deleteProperty(navigator, 'share');
  });

  it('stays idle when the share sheet is dismissed', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError'));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Settings />, { wrapper: Wrapper });

    const button = screen.getByText('Share Settings').closest('button')!;
    fireEvent.click(button);

    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(writeText).not.toHaveBeenCalled();
    expect(button.getAttribute('data-status')).toBe('idle');
    Reflect.deleteProperty(navigator, 'share');
  });

  it('falls back to copying when native share fails', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Settings />, { wrapper: Wrapper });

    const button = screen.getByText('Share Settings').closest('button')!;
    fireEvent.click(button);

    await waitFor(() => expect(button.getAttribute('data-status')).toBe('success'));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/s/add-sub`);
    expect(button.textContent).toContain('Copied!');
    Reflect.deleteProperty(navigator, 'share');
  });

  describe('ready-made sets', () => {
    const preset = (slug: string) => screen.getByTestId('presets').querySelector(`[data-preset="${slug}"]`) as HTMLButtonElement;
    const stored = () => JSON.parse(window.localStorage.getItem('math-practice:testParameters') ?? '{}');
    const shareLink = () => screen.getByTestId('share-link').textContent;

    it('offers every preset with a spoken name in the current language', () => {
      render(<Settings />, { wrapper: Wrapper });

      const group = screen.getByRole('group', { name: 'Ready-made sets' });
      expect(within(group).getAllByRole('button')).toHaveLength(10);
      expect(within(group).getByRole('button', { name: 'Addition + Subtraction: 50' })).toBe(preset('add-sub-50'));
      expect(preset('multi-6789').textContent).toContain('7 × 8');

      fireEvent.click(screen.getByRole('button', { name: 'Deutsch' }));
      expect(within(screen.getByRole('group', { name: 'Fertige Übungen' })).getByRole('button', { name: 'Multiplikation: 100' }))
        .toBe(preset('multi-100'));
    });

    it('applies a preset with one tap and shares it under its name', () => {
      render(<Settings />, { wrapper: Wrapper });
      expect(screen.getByTestId('presets').querySelector('[aria-pressed="true"]')).toBeNull();

      fireEvent.click(preset('add-sub-50'));

      expect(preset('add-sub-50').getAttribute('aria-pressed')).toBe('true');
      expect(preset('add-sub-50').className).toContain('bg-neo-orange');
      expect(stored()).toMatchObject({
        operations: ['addition', 'subtraction'],
        firstOperandMin: 1,
        firstOperandMax: 50,
        secondOperandMin: 1,
        secondOperandMax: 50,
        resultMax: 50,
      });
      expect((screen.getByLabelText('Largest result') as HTMLInputElement).value).toBe('50');
      expect(shareLink()).toBe(`${window.location.host}/s/add-sub-50`);
    });

    it('switches between presets, including ones with their own rounding targets', () => {
      render(<Settings />, { wrapper: Wrapper });

      fireEvent.click(preset('add-sub-50'));
      fireEvent.click(preset('round-1000'));

      expect(preset('add-sub-50').getAttribute('aria-pressed')).toBe('false');
      expect(preset('round-1000').getAttribute('aria-pressed')).toBe('true');
      expect(stored()).toMatchObject({ operations: ['rounding'], roundingNearest: [10, 100], resultMax: null, firstOperandMin: 101 });
      expect(screen.getByTestId('rounding-settings')).toBeDefined();
      expect((screen.getByLabelText('Largest result') as HTMLInputElement).value).toBe('');
    });

    it('keeps the teacher\'s answer layout when a preset is applied and adds it to the link', () => {
      render(<Settings />, { wrapper: Wrapper });

      fireEvent.click(within(screen.getByRole('group', { name: 'Number of Answers' })).getByRole('button', { name: '4' }));
      fireEvent.click(screen.getByLabelText('Randomize answer options'));
      fireEvent.click(preset('multi-100'));

      expect(stored()).toMatchObject({ operations: ['multiplication'], numberOfResults: 4, sortResults: true });
      expect(preset('multi-100').getAttribute('aria-pressed')).toBe('true');
      expect(shareLink()).toBe(`${window.location.host}/s/multi-100-n4-sorted`);
    });

    it('lights up a preset when the same options are chosen by hand', () => {
      render(<Settings />, { wrapper: Wrapper });

      fireEvent.click(screen.getByTitle('Multiplication'));
      fireEvent.click(screen.getByTitle('Addition'));
      expect(preset('multi-100').getAttribute('aria-pressed')).toBe('false');
      fireEvent.click(screen.getByTitle('Subtraction'));

      expect(preset('multi-100').getAttribute('aria-pressed')).toBe('true');
      expect(shareLink()).toBe(`${window.location.host}/s/multi-100`);
    });

    it('drops the preset name as soon as the exercise itself is changed', () => {
      render(<Settings />, { wrapper: Wrapper });

      fireEvent.click(preset('add-sub-50'));
      fireEvent.change(screen.getByLabelText('Largest result'), { target: { value: '40' } });

      expect(preset('add-sub-50').getAttribute('aria-pressed')).toBe('false');
      expect(shareLink()).toBe(`${window.location.host}/s/add-sub-1-50-max40`);
    });

    it('shows the preset that a shared link selected', () => {
      window.history.pushState({}, '', '/s/div-100');
      render(<Settings />, { wrapper: Wrapper });

      expect(preset('div-100').getAttribute('aria-pressed')).toBe('true');
      expect(screen.getByText('Settings loaded from shared link')).toBeDefined();
    });
  });

  describe('operand fields', () => {
    const stored = () => JSON.parse(window.localStorage.getItem('math-practice:testParameters')!);
    const operandField = (range: string, label: string) =>
      within(screen.getByRole('group', { name: range })).getByLabelText(label) as HTMLInputElement;

    it('keeps an emptied field empty while the last number stays saved and shared', () => {
      render(<Settings />, { wrapper: Wrapper });
      const max = operandField('First Operand', 'Max');
      fireEvent.change(max, { target: { value: '20' } });
      const link = screen.getByTestId('share-link').textContent;

      fireEvent.change(max, { target: { value: '' } });

      expect(max.value).toBe('');
      expect(stored().firstOperandMax).toBe(20);
      expect(screen.getByTestId('share-link').textContent).toBe(link);

      fireEvent.change(max, { target: { value: '5' } });
      expect(max.value).toBe('5');
      expect(stored().firstOperandMax).toBe(5);
    });

    it('saves a zero typed on purpose', () => {
      render(<Settings />, { wrapper: Wrapper });
      const min = operandField('Second Operand', 'Min');

      fireEvent.change(min, { target: { value: '' } });
      fireEvent.change(min, { target: { value: '0' } });

      expect(min.value).toBe('0');
      expect(stored().secondOperandMin).toBe(0);
    });

    it('shows the saved number again in a field left empty', () => {
      render(<Settings />, { wrapper: Wrapper });
      const min = operandField('First Operand', 'Min');

      fireEvent.change(min, { target: { value: '' } });
      fireEvent.blur(min);

      expect(min.value).toBe('1');
    });

    it('fills an empty field when a ready-made set is applied', () => {
      render(<Settings />, { wrapper: Wrapper });
      const max = operandField('First Operand', 'Max');

      fireEvent.change(max, { target: { value: '' } });
      fireEvent.click(document.querySelector('[data-preset="add-sub-50"]')!);

      expect(max.value).toBe(String(stored().firstOperandMax));
      expect(max.value).not.toBe('');
    });

    it('still orders a minimum typed above the maximum', () => {
      render(<Settings />, { wrapper: Wrapper });
      const min = operandField('First Operand', 'Min');
      const max = operandField('First Operand', 'Max');

      fireEvent.change(min, { target: { value: '30' } });

      expect(min.value).toBe('10');
      expect(max.value).toBe('30');
    });
  });

  describe('largest result', () => {
    it('is empty by default and saves a limit', () => {
      render(<Settings />, { wrapper: Wrapper });

      const input = screen.getByLabelText('Largest result') as HTMLInputElement;
      expect(input.value).toBe('');
      expect(input.placeholder).toBe('No limit');

      fireEvent.change(input, { target: { value: '20' } });

      expect(JSON.parse(window.localStorage.getItem('math-practice:testParameters')!).resultMax).toBe(20);
      expect(screen.getByTestId('share-link').textContent).toBe(`${window.location.host}/s/add-sub-max20`);
    });

    it('removes the limit when the field is cleared or set to zero', () => {
      render(<Settings />, { wrapper: Wrapper });

      const input = screen.getByLabelText('Largest result') as HTMLInputElement;
      fireEvent.change(input, { target: { value: '20' } });
      fireEvent.change(input, { target: { value: '' } });
      expect(JSON.parse(window.localStorage.getItem('math-practice:testParameters')!).resultMax).toBeNull();

      fireEvent.change(input, { target: { value: '0' } });
      expect(input.value).toBe('');
      expect(screen.getByTestId('share-link').textContent).toBe(`${window.location.host}/s/add-sub`);
    });
  });

  describe('share link', () => {
    it('shows the exact link and follows every change', () => {
      render(<Settings />, { wrapper: Wrapper });

      const link = screen.getByTestId('share-link');
      expect(link.textContent).toBe(`${window.location.host}/s/add-sub`);

      fireEvent.click(screen.getByTitle('Division'));
      expect(link.textContent).toBe(`${window.location.host}/s/add-sub-div`);

      fireEvent.click(screen.getByTitle('Rounding'));
      fireEvent.click(screen.getByRole('button', { name: '100' }));
      fireEvent.click(screen.getByLabelText('Show the number line'));
      expect(link.textContent).toBe(`${window.location.host}/s/add-sub-div-round-to10-to100-line`);
    });

    it('shares the link that is shown', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      render(<Settings />, { wrapper: Wrapper });

      fireEvent.click(screen.getByTestId('presets').querySelector('[data-preset="multi-6789"]')!);
      fireEvent.click(screen.getByText('Share Settings').closest('button')!);

      await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/s/multi-6789`));
      expect(`${window.location.origin}/s/multi-6789`).toContain(screen.getByTestId('share-link').textContent!);
    });

    it('shares hand-made settings as plain words', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      render(<Settings />, { wrapper: Wrapper });

      fireEvent.click(screen.getByTitle('Comparison'));
      fireEvent.click(screen.getByRole('button', { name: 'Sums' }));
      fireEvent.click(screen.getByText('Share Settings').closest('button')!);

      await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/s/add-sub-compare-nums-sums`));
    });
  });

  it('keeps the title and close button in a sticky header', () => {
    render(<Settings />, { wrapper: Wrapper });

    const header = screen.getByTestId('settings-header');
    expect(header.className).toContain('sticky');
    expect(header.contains(screen.getByRole('heading', { level: 1 }))).toBe(true);
    expect(header.contains(screen.getByTestId('settings-close'))).toBe(true);
  });
});
