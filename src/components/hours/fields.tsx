// Small labelled inputs reused by the panels.
import type { ChangeEvent } from 'react';

interface TimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** A 24h clock input. The browser shows a native time picker on mobile. */
export function TimeField({ label, value, onChange }: TimeFieldProps) {
  return (
    <label className="flex flex-col gap-xs">
      <span className="label">{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        className="input"
      />
    </label>
  );
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
}

/** A whole-number input that never returns NaN or a negative number. */
export function NumberField({ label, value, onChange, max }: NumberFieldProps) {
  return (
    <label className="flex flex-col gap-xs">
      <span className="label">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(toWholeNumber(e.target.value))}
        className="input"
      />
    </label>
  );
}

export function toWholeNumber(text: string): number {
  const n = Math.floor(Number(text));
  return Number.isFinite(n) && n > 0 ? n : 0;
}
