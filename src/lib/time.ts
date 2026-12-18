// Pure time math for the Hours Calculator.
// Everything is stored as a whole number of MINUTES. Integers avoid
// floating-point surprises (0.1 + 0.2 !== 0.3) and make the math simple.
// No React, no DOM: these functions can be tested and reused anywhere.

export const MINUTES_PER_DAY = 24 * 60;

/**
 * Parse a clock time like "09:30" or "9:30" into minutes since midnight.
 * Returns null when the text is not a valid 24-hour time.
 */
export function parseClock(text: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/**
 * Parse a duration like "7:30" (7 h 30 min), "45:00" or "8" (8 h) into minutes.
 * Hours may be above 24 because a duration is not a clock time.
 */
export function parseDuration(text: string): number | null {
  const match = /^(\d+)(?::(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = match[2] === undefined ? 0 : Number(match[2]);
  if (minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Build minutes from separate hour and minute numbers (used by number inputs). */
export function toMinutes(hours: number, minutes: number): number {
  return Math.round(hours * 60 + minutes);
}

/**
 * Minutes from start to end. If end is earlier than start, the period
 * passes midnight (a night shift): 22:00 -> 06:00 is 8 hours, not -16.
 */
export function minutesBetween(start: number, end: number): number {
  const diff = end - start;
  return diff >= 0 ? diff : diff + MINUTES_PER_DAY;
}

export interface Shift {
  /** Clock time in minutes since midnight */
  start: number;
  /** Clock time in minutes since midnight */
  end: number;
  /** Unpaid break length in minutes */
  breakMinutes: number;
}

/** Worked minutes for one shift: time between start and end, minus the break. */
export function shiftMinutes(shift: Shift): number {
  const worked = minutesBetween(shift.start, shift.end) - shift.breakMinutes;
  return Math.max(0, worked);
}

/** Total worked minutes over several shifts. */
export function totalShiftMinutes(shifts: Shift[]): number {
  return shifts.reduce((sum, shift) => sum + shiftMinutes(shift), 0);
}

/** Add or subtract two durations. The result can be negative. */
export function combineDurations(a: number, b: number, operation: 'add' | 'subtract'): number {
  return operation === 'add' ? a + b : a - b;
}

/** 450 -> "7h 30m", -90 -> "-1h 30m", 0 -> "0h 0m" */
export function formatDuration(totalMinutes: number): string {
  const sign = totalMinutes < 0 ? '-' : '';
  const abs = Math.abs(totalMinutes);
  return `${sign}${Math.floor(abs / 60)}h ${abs % 60}m`;
}

/** 450 -> "7:30" (the format people type into timesheets) */
export function formatHoursMinutes(totalMinutes: number): string {
  const sign = totalMinutes < 0 ? '-' : '';
  const abs = Math.abs(totalMinutes);
  return `${sign}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`;
}

/** 450 -> 7.5, rounded to 2 decimals (the format payroll uses) */
export function toDecimalHours(totalMinutes: number): number {
  return Math.round((totalMinutes / 60) * 100) / 100;
}
