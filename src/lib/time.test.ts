import { describe, expect, it } from 'vitest';
import {
  combineDurations,
  formatDuration,
  formatHoursMinutes,
  minutesBetween,
  parseClock,
  parseDuration,
  shiftMinutes,
  toDecimalHours,
  totalShiftMinutes,
} from './time';

describe('parseClock', () => {
  it('reads valid 24-hour times', () => {
    expect(parseClock('09:30')).toBe(570);
    expect(parseClock('9:30')).toBe(570);
    expect(parseClock('00:00')).toBe(0);
    expect(parseClock('23:59')).toBe(1439);
  });

  it('rejects invalid times', () => {
    expect(parseClock('24:00')).toBeNull();
    expect(parseClock('12:60')).toBeNull();
    expect(parseClock('abc')).toBeNull();
    expect(parseClock('')).toBeNull();
  });
});

describe('parseDuration', () => {
  it('reads h:mm and whole hours, including more than 24 h', () => {
    expect(parseDuration('7:30')).toBe(450);
    expect(parseDuration('8')).toBe(480);
    expect(parseDuration('45:15')).toBe(2715);
  });

  it('rejects invalid durations', () => {
    expect(parseDuration('1:75')).toBeNull();
    expect(parseDuration('-2')).toBeNull();
    expect(parseDuration('two')).toBeNull();
  });
});

describe('minutesBetween', () => {
  it('counts a normal day period', () => {
    expect(minutesBetween(parseClock('09:00')!, parseClock('17:30')!)).toBe(510);
  });

  it('handles periods that pass midnight', () => {
    expect(minutesBetween(parseClock('22:00')!, parseClock('06:00')!)).toBe(480);
  });

  it('returns 0 when start equals end', () => {
    expect(minutesBetween(600, 600)).toBe(0);
  });
});

describe('shifts', () => {
  const day = { start: parseClock('09:00')!, end: parseClock('17:30')!, breakMinutes: 30 };
  const night = { start: parseClock('22:00')!, end: parseClock('06:00')!, breakMinutes: 45 };

  it('subtracts the break from one shift', () => {
    expect(shiftMinutes(day)).toBe(480);
    expect(shiftMinutes(night)).toBe(435);
  });

  it('never returns negative worked time', () => {
    expect(shiftMinutes({ start: 600, end: 630, breakMinutes: 60 })).toBe(0);
  });

  it('totals several shifts', () => {
    expect(totalShiftMinutes([day, night])).toBe(915);
    expect(totalShiftMinutes([])).toBe(0);
  });
});

describe('combineDurations', () => {
  it('adds and subtracts', () => {
    expect(combineDurations(150, 105, 'add')).toBe(255);
    expect(combineDurations(60, 150, 'subtract')).toBe(-90);
  });
});

describe('formatting', () => {
  it('formats as hours and minutes', () => {
    expect(formatDuration(450)).toBe('7h 30m');
    expect(formatDuration(-90)).toBe('-1h 30m');
    expect(formatHoursMinutes(455)).toBe('7:35');
    expect(formatHoursMinutes(5)).toBe('0:05');
  });

  it('converts to decimal hours', () => {
    expect(toDecimalHours(450)).toBe(7.5);
    expect(toDecimalHours(20)).toBe(0.33);
  });
});
