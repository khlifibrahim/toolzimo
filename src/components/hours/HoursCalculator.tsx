// The Hours Calculator island. Astro renders it to HTML at build time,
// then `client:load` makes it interactive in the browser.
import { useRef, useState, type KeyboardEvent } from 'react';
import { combineDurations, minutesBetween, parseClock, shiftMinutes, toMinutes } from '../../lib/time';
import { NumberField, TimeField } from './fields';
import { ResultBox } from './ResultBox';
import { ShiftsPanel } from './ShiftsPanel';

const MODES = [
  { id: 'shifts', label: 'Total of shifts' },
  { id: 'between', label: 'Hours between two times' },
  { id: 'breaks', label: 'Work hours with breaks' },
  { id: 'add', label: 'Add / subtract time' },
] as const;

type ModeId = (typeof MODES)[number]['id'];

export default function HoursCalculator() {
  const [mode, setMode] = useState<ModeId>('shifts');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Keyboard support for tabs (WAI-ARIA pattern): arrow keys move between tabs.
  function onTabKeyDown(event: KeyboardEvent, index: number) {
    const keys: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: MODES.length - 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = (keys[event.key] + MODES.length) % MODES.length;
    setMode(MODES[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <article className="card flex flex-col gap-lg p-md sm:p-xl">
      <div
        role="tablist"
        aria-label="Hours calculation modes"
        className="grid grid-cols-2 gap-xs rounded-md bg-surface-container p-xs sm:grid-cols-4"
      >
        {MODES.map((m, index) => {
          const selected = m.id === mode;
          return (
            <button
              key={m.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              role="tab"
              id={`tab-${m.id}`}
              aria-selected={selected}
              aria-controls={`panel-${m.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setMode(m.id)}
              onKeyDown={(e) => onTabKeyDown(e, index)}
              className={`min-h-11 cursor-pointer rounded-sm px-sm py-sm text-center text-label-md transition-colors duration-150 ${
                selected
                  ? 'bg-surface-lowest text-primary shadow-sm dark:bg-surface-low'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`panel-${mode}`} aria-labelledby={`tab-${mode}`}>
        {mode === 'shifts' && <ShiftsPanel />}
        {mode === 'between' && <BetweenPanel />}
        {mode === 'breaks' && <BreaksPanel />}
        {mode === 'add' && <AddSubtractPanel />}
      </div>
    </article>
  );
}

function BetweenPanel() {
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('17:30');
  const s = parseClock(start);
  const e = parseClock(end);
  const result = s === null || e === null ? null : minutesBetween(s, e);

  return (
    <div className="flex flex-col gap-md sm:gap-lg">
      <p className="text-body-md text-on-surface-variant">
        Find the time between a start and an end time. If the end is earlier, it counts into the next day.
      </p>
      <div className="grid max-w-[28rem] grid-cols-2 gap-sm sm:gap-md">
        <TimeField label="Start time" value={start} onChange={setStart} />
        <TimeField label="End time" value={end} onChange={setEnd} />
      </div>
      <ResultBox
        label="Time between"
        minutes={result}
        onReset={() => {
          setStart('09:00');
          setEnd('17:30');
        }}
      />
    </div>
  );
}

function BreaksPanel() {
  const [clockIn, setClockIn] = useState('08:30');
  const [clockOut, setClockOut] = useState('17:00');
  const [breakMinutes, setBreakMinutes] = useState(30);
  const s = parseClock(clockIn);
  const e = parseClock(clockOut);
  const result = s === null || e === null ? null : shiftMinutes({ start: s, end: e, breakMinutes });

  return (
    <div className="flex flex-col gap-md sm:gap-lg">
      <p className="text-body-md text-on-surface-variant">
        Calculate one workday minus unpaid lunch or rest breaks.
      </p>
      <div className="grid max-w-[36rem] grid-cols-2 gap-sm sm:grid-cols-3 sm:gap-md">
        <TimeField label="Clock in" value={clockIn} onChange={setClockIn} />
        <TimeField label="Clock out" value={clockOut} onChange={setClockOut} />
        <div className="col-span-2 sm:col-span-1">
          <NumberField label="Break (minutes)" value={breakMinutes} onChange={setBreakMinutes} />
        </div>
      </div>
      <ResultBox
        label="Hours worked"
        minutes={result}
        onReset={() => {
          setClockIn('08:30');
          setClockOut('17:00');
          setBreakMinutes(30);
        }}
      />
    </div>
  );
}

function AddSubtractPanel() {
  const [a, setA] = useState({ hours: 8, minutes: 30 });
  const [b, setB] = useState({ hours: 1, minutes: 45 });
  const [operation, setOperation] = useState<'add' | 'subtract'>('add');
  const result = combineDurations(toMinutes(a.hours, a.minutes), toMinutes(b.hours, b.minutes), operation);

  return (
    <div className="flex flex-col gap-md sm:gap-lg">
      <p className="text-body-md text-on-surface-variant">Add or subtract two durations in hours and minutes.</p>

      <div className="flex flex-col gap-md sm:flex-row sm:items-end">
        <fieldset className="grid flex-1 grid-cols-2 gap-sm">
          <legend className="sr-only">First duration</legend>
          <NumberField label="Hours" value={a.hours} onChange={(hours) => setA({ ...a, hours })} />
          <NumberField label="Minutes" value={a.minutes} onChange={(minutes) => setA({ ...a, minutes })} />
        </fieldset>

        <div role="group" aria-label="Operation" className="flex gap-xs rounded-md bg-surface-container p-xs">
          {(['add', 'subtract'] as const).map((op) => (
            <button
              key={op}
              type="button"
              aria-pressed={operation === op}
              aria-label={op === 'add' ? 'Add' : 'Subtract'}
              onClick={() => setOperation(op)}
              className={`min-h-10 flex-1 cursor-pointer rounded-sm px-md text-title-lg ${
                operation === op ? 'bg-surface-lowest text-primary shadow-sm dark:bg-surface-low' : 'text-on-surface-variant'
              }`}
            >
              {op === 'add' ? '+' : '−'}
            </button>
          ))}
        </div>

        <fieldset className="grid flex-1 grid-cols-2 gap-sm">
          <legend className="sr-only">Second duration</legend>
          <NumberField label="Hours" value={b.hours} onChange={(hours) => setB({ ...b, hours })} />
          <NumberField label="Minutes" value={b.minutes} onChange={(minutes) => setB({ ...b, minutes })} />
        </fieldset>
      </div>

      <ResultBox
        label="Result"
        minutes={result}
        onReset={() => {
          setA({ hours: 8, minutes: 30 });
          setB({ hours: 1, minutes: 45 });
          setOperation('add');
        }}
      />
    </div>
  );
}

