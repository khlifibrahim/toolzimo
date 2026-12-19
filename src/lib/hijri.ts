// Hijri <-> Gregorian conversion with the browser's built-in calendar data.
// `Intl.DateTimeFormat` knows the Umm al-Qura calendar (Saudi Arabia's official
// Hijri calendar), so we need no library: 0 KB extra.
//
// All Gregorian dates are handled at UTC midnight. Using UTC everywhere avoids
// time zone bugs (a local midnight can be "yesterday" in UTC).

export interface HijriDate {
  year: number;
  /** 1 = Muharram ... 12 = Dhu al-Hijjah */
  month: number;
  day: number;
}

export const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  'Rabi al-Awwal',
  'Rabi al-Thani',
  'Jumada al-Awwal',
  'Jumada al-Thani',
  'Rajab',
  'Shaban',
  'Ramadan',
  'Shawwal',
  'Dhu al-Qadah',
  'Dhu al-Hijjah',
] as const;

export const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
] as const;

/** Years where the built-in Umm al-Qura data is reliable. */
export const MIN_HIJRI_YEAR = 1300;
export const MAX_HIJRI_YEAR = 1600;

const DAY_MS = 24 * 60 * 60 * 1000;

// Created once and reused: building an Intl formatter is slow-ish.
const umalqura = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** A Date at UTC midnight for a Gregorian year, month (1-12) and day. */
export function utcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

/** Move a date by a number of days (negative goes back). */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Gregorian -> Hijri. `adjustDays` shifts the result for moon-sighting countries. */
export function toHijri(date: Date, adjustDays = 0): HijriDate {
  const parts = umalqura.formatToParts(addDays(date, adjustDays));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** A number that grows with the Hijri date; months count as 30 days. */
function rank(h: HijriDate): number {
  return h.year * 360 + (h.month - 1) * 30 + h.day;
}

/**
 * Hijri -> Gregorian, or null if that Hijri day does not exist
 * (e.g. 30 of a month that only has 29 days).
 * Intl only converts Gregorian -> Hijri, so we guess a date and correct it
 * until Intl gives back the Hijri date we want.
 */
export function toGregorian(target: HijriDate, adjustDays = 0): Date | null {
  const { year, month, day } = target;
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < MIN_HIJRI_YEAR ||
    year > MAX_HIJRI_YEAR ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 30
  ) {
    return null;
  }

  // First guess: the Hijri epoch (16 July 622) plus the average length of
  // the elapsed Hijri years (354.367 days) and months (29.53 days).
  const epoch = Date.UTC(622, 6, 16);
  let guess = new Date(epoch + Math.round((year - 1) * 354.367 + (month - 1) * 29.53 + (day - 1)) * DAY_MS);

  // Correct the guess. Each step jumps by the remaining difference.
  for (let i = 0; i < 20; i++) {
    const diff = rank(target) - rank(toHijri(guess));
    if (diff === 0) break;
    guess = addDays(guess, Math.max(-30, Math.min(30, diff)));
  }

  // Final check in a small window: this also rejects days that do not exist.
  for (const offset of [0, -1, 1, -2, 2]) {
    const candidate = addDays(guess, offset);
    const h = toHijri(candidate);
    if (h.year === year && h.month === month && h.day === day) {
      return addDays(candidate, -adjustDays);
    }
  }
  return null;
}

/** 29 or 30: how many days a Hijri month has. */
export function daysInHijriMonth(year: number, month: number): number {
  return toGregorian({ year, month, day: 30 }) ? 30 : 29;
}

/** { year: 1448, month: 7, day: 10 } -> "10 Rajab 1448 AH" */
export function formatHijri(h: HijriDate): string {
  return `${h.day} ${HIJRI_MONTHS_EN[h.month - 1]} ${h.year} AH`;
}

/** Same date in Arabic: "10 رجب 1448 هـ" */
export function formatHijriArabic(h: HijriDate): string {
  return `${h.day} ${HIJRI_MONTHS_AR[h.month - 1]} ${h.year} هـ`;
}

const gregorianFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "Saturday 19 December 2026" */
export function formatGregorian(date: Date): string {
  return gregorianFormat.format(date).replace(',', '');
}

/** "2026-12-19" (the value format of <input type="date">) -> UTC Date, or null */
export function parseIsoDate(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  const date = utcDate(Number(match[1]), Number(match[2]), Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** UTC Date -> "2026-12-19" */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Today's date at UTC midnight, based on the visitor's LOCAL calendar day. */
export function todayUtc(now = new Date()): Date {
  return utcDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
