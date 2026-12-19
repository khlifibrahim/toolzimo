import { useState } from 'react';
import { formatDuration, parseClock, shiftMinutes, type Shift } from '../../lib/time';
import { toWholeNumber } from './fields';
import { Icon } from '../ui/Icon';
import { ResultBox } from './ResultBox';

/** What the user typed for one shift (strings, because inputs give strings). */
interface ShiftRow {
  /** Stable id for React's `key`, so rows keep their state when one is deleted */
  id: number;
  start: string;
  end: string;
  breakMinutes: number;
}

const DEFAULT_ROWS: Omit<ShiftRow, 'id'>[] = [
  { start: '09:00', end: '17:00', breakMinutes: 30 },
  { start: '09:00', end: '17:00', breakMinutes: 30 },
];

let nextId = 0;
const withId = (row: Omit<ShiftRow, 'id'>): ShiftRow => ({ ...row, id: nextId++ });

/** Convert a row to a Shift, or null if a time is missing or invalid. */
function toShift(row: ShiftRow): Shift | null {
  const start = parseClock(row.start);
  const end = parseClock(row.end);
  if (start === null || end === null) return null;
  return { start, end, breakMinutes: row.breakMinutes };
}

const rowInput =
  'min-h-11 w-full rounded-md border border-outline-variant bg-surface-lowest px-sm text-body-md tabular-nums text-on-surface focus:border-primary focus:outline-none dark:bg-surface-low';

export function ShiftsPanel() {
  const [rows, setRows] = useState<ShiftRow[]>(() => DEFAULT_ROWS.map(withId));

  // Derived state: totals are computed from `rows` on every render, never stored.
  const rowMinutes = rows.map((row) => {
    const shift = toShift(row);
    return shift ? shiftMinutes(shift) : null;
  });
  const total = rowMinutes.every((m) => m !== null)
    ? rowMinutes.reduce<number>((sum, m) => sum + (m ?? 0), 0)
    : null;

  function update(id: number, patch: Partial<ShiftRow>) {
    // Immutable update: build a new array instead of changing the old one.
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function remove(id: number) {
    setRows((current) => (current.length > 1 ? current.filter((row) => row.id !== id) : current));
  }

  function add() {
    setRows((current) => [...current, withId({ start: '09:00', end: '17:00', breakMinutes: 30 })]);
  }

  return (
    <div className="flex flex-col gap-md sm:gap-lg">
      <p className="text-body-md text-on-surface-variant">
        Add one row per shift. Night shifts that end after midnight are counted correctly.
      </p>

      {/* Column titles: only on bigger screens, where rows are a table-like grid */}
      <div className="hidden grid-cols-12 gap-md px-sm text-label-md text-outline sm:grid">
        <span className="col-span-3">Start time</span>
        <span className="col-span-3">End time</span>
        <span className="col-span-3">Break (min)</span>
        <span className="col-span-2 text-right">Row total</span>
      </div>

      <ol className="flex flex-col gap-md sm:gap-sm">
        {rows.map((row, index) => {
          const minutes = rowMinutes[index];
          const n = index + 1;
          const totalText = minutes === null ? '–' : formatDuration(minutes);
          const deleteButton = (
            <button
              type="button"
              onClick={() => remove(row.id)}
              disabled={rows.length === 1}
              aria-label={`Delete shift ${n}`}
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-high hover:text-error disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="delete" />
            </button>
          );
          return (
            <li
              key={row.id}
              className="grid grid-cols-2 items-center gap-sm rounded-md border border-outline-variant bg-surface-low p-md sm:grid-cols-12 sm:gap-md sm:p-sm dark:bg-surface-container"
            >
              {/* Mobile only: card header with the row total and delete button */}
              <div className="col-span-2 flex items-center justify-between gap-sm sm:hidden">
                <span className="label">Shift {n}</span>
                <div className="flex items-center gap-sm">
                  <span className="text-title-md tabular-nums text-primary">{totalText}</span>
                  {deleteButton}
                </div>
              </div>

              <label className="col-span-1 flex flex-col gap-xs sm:col-span-3">
                <span className="label sm:sr-only">Start</span>
                <input
                  type="time"
                  aria-label={`Shift ${n} start time`}
                  value={row.start}
                  onChange={(e) => update(row.id, { start: e.target.value })}
                  className={rowInput}
                />
              </label>
              <label className="col-span-1 flex flex-col gap-xs sm:col-span-3">
                <span className="label sm:sr-only">End</span>
                <input
                  type="time"
                  aria-label={`Shift ${n} end time`}
                  value={row.end}
                  onChange={(e) => update(row.id, { end: e.target.value })}
                  className={rowInput}
                />
              </label>
              <label className="col-span-2 flex flex-col gap-xs sm:col-span-3">
                <span className="label sm:sr-only">Break (minutes)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  aria-label={`Shift ${n} break in minutes`}
                  value={row.breakMinutes}
                  onChange={(e) => update(row.id, { breakMinutes: toWholeNumber(e.target.value) })}
                  className={`${rowInput} px-md`}
                />
              </label>

              {/* Desktop only: total and delete at the end of the row */}
              <span className="hidden text-right text-title-md tabular-nums text-primary sm:col-span-2 sm:block">
                {totalText}
              </span>
              <div className="hidden justify-end sm:col-span-1 sm:flex">{deleteButton}</div>
            </li>
          );
        })}
      </ol>

      <div>
        <button type="button" onClick={add} className="btn-tonal w-full px-md sm:w-auto">
          <Icon name="add" size={18} />
          Add shift
        </button>
      </div>

      <ResultBox
        label="Total hours"
        minutes={total}
        badge={`${rows.length} ${rows.length === 1 ? 'shift' : 'shifts'}`}
        onReset={() => setRows(DEFAULT_ROWS.map(withId))}
      />
    </div>
  );
}
