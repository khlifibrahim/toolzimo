// The Hijri Converter island: today's date + two conversion tabs.
import { useEffect, useState } from 'react';
import {
  HIJRI_MONTHS_AR,
  HIJRI_MONTHS_EN,
  MAX_HIJRI_YEAR,
  MIN_HIJRI_YEAR,
  daysInHijriMonth,
  formatGregorian,
  formatHijri,
  formatHijriArabic,
  parseIsoDate,
  toGregorian,
  toHijri,
  toIsoDate,
  todayUtc,
  type HijriDate,
} from '../../lib/hijri';
import { Icon } from '../ui/Icon';
import { Tabs } from '../ui/Tabs';

const MODES = [
  { id: 'to-hijri', label: 'Gregorian to Hijri' },
  { id: 'to-gregorian', label: 'Hijri to Gregorian' },
] as const;

type ModeId = (typeof MODES)[number]['id'];

export default function HijriConverter() {
  const [mode, setMode] = useState<ModeId>('to-hijri');
  // -1, 0 or +1 day, for countries that follow local moon sighting.
  const [adjust, setAdjust] = useState(0);

  return (
    <div className="flex flex-col gap-lg">
      <TodayCard adjust={adjust} />

      <article className="card flex flex-col gap-lg p-md sm:p-xl">
        <Tabs label="Conversion direction" tabs={MODES} selected={mode} onSelect={setMode} columns={2}>
          {mode === 'to-hijri' ? <ToHijriPanel adjust={adjust} /> : <ToGregorianPanel adjust={adjust} />}
        </Tabs>

        <label className="flex flex-col gap-xs sm:max-w-[20rem]">
          <span className="label">Adjustment (moon sighting)</span>
          <select value={adjust} onChange={(e) => setAdjust(Number(e.target.value))} className="input">
            <option value={-1}>−1 day</option>
            <option value={0}>None (Umm al-Qura)</option>
            <option value={1}>+1 day</option>
          </select>
        </label>
      </article>
    </div>
  );
}

/**
 * Today's Hijri date. It is computed in the browser AFTER the page loads
 * (useEffect), because the HTML is built once on the server: a date baked in
 * at build time would be wrong the next day.
 */
function TodayCard({ adjust }: { adjust: number }) {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(todayUtc()), []);

  const hijri = today ? toHijri(today, adjust) : null;

  return (
    <section
      aria-labelledby="today-heading"
      className="flex flex-col gap-xs rounded-md border border-outline-variant bg-primary-container p-lg"
    >
      <h2 id="today-heading" className="text-label-lg text-on-primary-container">
        Today's Hijri date
      </h2>
      <p className="min-h-10 text-headline-sm text-on-primary-container sm:text-headline-lg">
        {hijri ? formatHijri(hijri) : '\u00a0'}
      </p>
      <p lang="ar" dir="rtl" className="min-h-7 self-start text-title-lg text-on-primary-container">
        {hijri ? formatHijriArabic(hijri) : '\u00a0'}
      </p>
      <p className="min-h-6 text-body-md text-on-primary-container">{today ? formatGregorian(today) : '\u00a0'}</p>
    </section>
  );
}

function ToHijriPanel({ adjust }: { adjust: number }) {
  const [value, setValue] = useState('');
  // Fill in today's date after load (same reason as TodayCard).
  useEffect(() => setValue(toIsoDate(todayUtc())), []);

  const date = parseIsoDate(value);
  const hijri = date ? toHijri(date, adjust) : null;
  const valid = hijri !== null && hijri.year >= MIN_HIJRI_YEAR && hijri.year <= MAX_HIJRI_YEAR;

  return (
    <div className="flex flex-col gap-md sm:gap-lg">
      <label className="flex flex-col gap-xs sm:max-w-[20rem]">
        <span className="label">Gregorian date</span>
        <input type="date" value={value} onChange={(e) => setValue(e.target.value)} className="input" />
      </label>
      <Result
        primary={valid ? formatHijri(hijri) : null}
        arabic={valid ? formatHijriArabic(hijri) : null}
        secondary={valid && date ? formatGregorian(date) : null}
        error={value && !valid ? 'Pick a date between 1883 and 2174.' : null}
      />
    </div>
  );
}

function ToGregorianPanel({ adjust }: { adjust: number }) {
  const [hijri, setHijri] = useState<HijriDate>({ year: 1447, month: 9, day: 1 });
  useEffect(() => setHijri(toHijri(todayUtc())), []);

  const date = toGregorian(hijri, adjust);
  const maxDay = hijri.year >= MIN_HIJRI_YEAR && hijri.year <= MAX_HIJRI_YEAR ? daysInHijriMonth(hijri.year, hijri.month) : 30;

  return (
    <div className="flex flex-col gap-md sm:gap-lg">
      <fieldset className="grid grid-cols-[5rem_1fr] gap-sm sm:max-w-[36rem] sm:grid-cols-[6rem_1fr_8rem] sm:gap-md">
        <legend className="sr-only">Hijri date</legend>
        <label className="flex flex-col gap-xs">
          <span className="label">Day</span>
          <select
            value={hijri.day}
            onChange={(e) => setHijri({ ...hijri, day: Number(e.target.value) })}
            className="input"
          >
            {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d} disabled={d > maxDay}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-xs">
          <span className="label">Month</span>
          <select
            value={hijri.month}
            onChange={(e) => setHijri({ ...hijri, month: Number(e.target.value) })}
            className="input"
          >
            {HIJRI_MONTHS_EN.map((name, i) => (
              <option key={name} value={i + 1}>
                {i + 1}. {name} ({HIJRI_MONTHS_AR[i]})
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 flex flex-col gap-xs sm:col-span-1">
          <span className="label">Year (AH)</span>
          <input
            type="number"
            inputMode="numeric"
            min={MIN_HIJRI_YEAR}
            max={MAX_HIJRI_YEAR}
            value={hijri.year || ''}
            onChange={(e) => setHijri({ ...hijri, year: Math.floor(Number(e.target.value)) })}
            className="input"
          />
        </label>
      </fieldset>

      <Result
        primary={date ? formatGregorian(date) : null}
        secondary={date ? formatHijri(hijri) : null}
        error={
          date
            ? null
            : hijri.day > maxDay
              ? `${HIJRI_MONTHS_EN[hijri.month - 1]} ${hijri.year} has only 29 days.`
              : `Enter a year between ${MIN_HIJRI_YEAR} and ${MAX_HIJRI_YEAR}.`
        }
      />
    </div>
  );
}

interface ResultProps {
  primary: string | null;
  arabic?: string | null;
  secondary: string | null;
  error: string | null;
}

function Result({ primary, arabic, secondary, error }: ResultProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!primary) return;
    try {
      await navigator.clipboard.writeText(arabic ? `${primary} (${arabic})` : primary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: nothing to do.
    }
  }

  return (
    <div className="flex flex-col gap-md rounded-md border border-outline-variant bg-surface-low p-lg sm:flex-row sm:items-center sm:justify-between sm:gap-lg dark:bg-surface-container">
      <div aria-live="polite" className="flex min-w-0 flex-col gap-xs">
        <span className="label">Result</span>
        {primary ? (
          <>
            <p className="text-headline-sm text-primary sm:text-headline-lg">{primary}</p>
            {arabic && (
              <p lang="ar" dir="rtl" className="self-start text-title-lg text-on-surface">
                {arabic}
              </p>
            )}
            {secondary && <p className="text-body-md text-on-surface-variant">{secondary}</p>}
          </>
        ) : (
          <p className="text-body-lg text-on-surface-variant">{error ?? '\u00a0'}</p>
        )}
      </div>
      <button type="button" onClick={copy} disabled={!primary} className="btn-primary shrink-0 disabled:opacity-50">
        <Icon name={copied ? 'check' : 'contentCopy'} size={18} />
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}
