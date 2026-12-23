'use client';

import React, { useId, useState } from 'react';
import { OPERAND_LIMIT } from '../testParameters';

interface OperandFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  labelClassName: string;
  inputClassName: string;
}

export const OperandField: React.FC<OperandFieldProps> = ({ label, value, onChange, labelClassName, inputClassName }) => {
  const id = useId();
  const [emptiedAt, setEmptiedAt] = useState<number | null>(null);

  if (emptiedAt !== null && emptiedAt !== value) setEmptiedAt(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const typed = parseInt(event.target.value, 10);
    if (Number.isNaN(typed)) {
      setEmptiedAt(value);
    } else {
      setEmptiedAt(null);
      onChange(typed);
    }
  };

  return (
    <div className="flex-1">
      <label className={labelClassName} htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        value={emptiedAt === value ? '' : String(value)}
        onChange={handleChange}
        onBlur={() => setEmptiedAt(null)}
        min="0"
        max={OPERAND_LIMIT}
        className={inputClassName}
      />
    </div>
  );
};
