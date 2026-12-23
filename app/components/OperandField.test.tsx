import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { OperandField } from './OperandField';

const field = (value: number, onChange: (value: number) => void = () => {}) => (
  <OperandField label="Min" value={value} onChange={onChange} labelClassName="label" inputClassName="input" />
);

const input = () => screen.getByLabelText('Min') as HTMLInputElement;

describe('OperandField', () => {
  it('shows the value in a labelled number input limited to the operand range', () => {
    render(field(7));

    expect(input().value).toBe('7');
    expect(input().type).toBe('number');
    expect(input().min).toBe('0');
    expect(input().max).toBe('1000');
    expect(input().className).toBe('input');
    expect(screen.getByText('Min').className).toBe('label');
  });

  it('reports typed numbers, including zero', () => {
    const onChange = vi.fn();
    render(field(7, onChange));

    fireEvent.change(input(), { target: { value: '25' } });
    fireEvent.change(input(), { target: { value: '0' } });

    expect(onChange.mock.calls).toEqual([[25], [0]]);
  });

  it('stays empty when cleared and reports nothing', () => {
    const onChange = vi.fn();
    render(field(7, onChange));

    fireEvent.change(input(), { target: { value: '' } });

    expect(input().value).toBe('');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows the value again when left empty', () => {
    render(field(7));

    fireEvent.change(input(), { target: { value: '' } });
    fireEvent.blur(input());

    expect(input().value).toBe('7');
  });

  it('shows a value that changed elsewhere while it was empty, and keeps showing it', () => {
    const { rerender } = render(field(7));

    fireEvent.change(input(), { target: { value: '' } });
    rerender(field(9));
    expect(input().value).toBe('9');

    rerender(field(7));
    expect(input().value).toBe('7');
  });

  it('shows the same number again after it was cleared and retyped', () => {
    const Controlled = () => {
      const [value, setValue] = React.useState(7);
      return field(value, setValue);
    };
    render(<Controlled />);

    fireEvent.change(input(), { target: { value: '' } });
    fireEvent.change(input(), { target: { value: '7' } });

    expect(input().value).toBe('7');
  });
});
