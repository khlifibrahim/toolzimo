import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysInHijriMonth,
  formatGregorian,
  formatHijri,
  formatHijriArabic,
  parseIsoDate,
  toGregorian,
  toHijri,
  toIsoDate,
  utcDate,
} from './hijri';

// Known Umm al-Qura dates (published Saudi calendar).
const known: [string, number, number, number][] = [
  ['2024-03-11', 1445, 9, 1], // 1 Ramadan 1445
  ['2024-04-10', 1445, 10, 1], // Eid al-Fitr 1445
  ['2024-07-07', 1446, 1, 1], // Islamic New Year 1446
  ['2026-12-19', 1448, 7, 10],
];

describe('toHijri', () => {
  it.each(known)('%s is %i-%i-%i', (iso, year, month, day) => {
    expect(toHijri(parseIsoDate(iso)!)).toEqual({ year, month, day });
  });

  it('applies a +1 / -1 day adjustment', () => {
    const date = parseIsoDate('2024-03-11')!;
    // Shaban 1445 had 29 days (1 Shaban = 11 Feb 2024).
    expect(toHijri(date, -1)).toEqual({ year: 1445, month: 8, day: 29 });
    expect(toHijri(date, 1)).toEqual({ year: 1445, month: 9, day: 2 });
  });
});

describe('toGregorian', () => {
  it.each(known)('%i-%i-%i gives back %s', (iso, year, month, day) => {
    expect(toIsoDate(toGregorian({ year, month, day })!)).toBe(iso);
  });

  it('round-trips every day for 3 years', () => {
    let date = utcDate(2024, 1, 1);
    for (let i = 0; i < 365 * 3; i++) {
      expect(toGregorian(toHijri(date))?.getTime()).toBe(date.getTime());
      date = addDays(date, 1);
    }
  });

  it('round-trips old and far-future dates', () => {
    for (const iso of ['1950-06-15', '1990-01-01', '2077-12-31']) {
      const date = parseIsoDate(iso)!;
      expect(toIsoDate(toGregorian(toHijri(date))!)).toBe(iso);
    }
  });

  it('rejects days that do not exist and out-of-range input', () => {
    const shortMonth = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find((m) => daysInHijriMonth(1446, m) === 29)!;
    expect(toGregorian({ year: 1446, month: shortMonth, day: 30 })).toBeNull();
    expect(toGregorian({ year: 1446, month: 13, day: 1 })).toBeNull();
    expect(toGregorian({ year: 1446, month: 1, day: 0 })).toBeNull();
    expect(toGregorian({ year: 200, month: 1, day: 1 })).toBeNull();
  });
});

describe('daysInHijriMonth', () => {
  it('is always 29 or 30, and a year has 354 or 355 days', () => {
    let total = 0;
    for (let m = 1; m <= 12; m++) {
      const days = daysInHijriMonth(1447, m);
      expect([29, 30]).toContain(days);
      total += days;
    }
    expect([354, 355]).toContain(total);
  });
});

describe('formatting', () => {
  it('formats Hijri and Gregorian dates', () => {
    const h = { year: 1448, month: 7, day: 10 };
    expect(formatHijri(h)).toBe('10 Rajab 1448 AH');
    expect(formatHijriArabic(h)).toBe('10 رجب 1448 هـ');
    expect(formatGregorian(utcDate(2026, 12, 19))).toBe('Saturday 19 December 2026');
  });

  it('parses ISO dates and rejects junk', () => {
    expect(toIsoDate(parseIsoDate('2026-12-19')!)).toBe('2026-12-19');
    expect(parseIsoDate('19/12/2026')).toBeNull();
    expect(parseIsoDate('')).toBeNull();
  });
});
