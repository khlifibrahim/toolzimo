import { useState } from 'react';
import { formatDuration, toDecimalHours } from '../../lib/time';
import { Icon } from '../ui/Icon';

interface ResultBoxProps {
  label: string;
  /** Result in minutes, or null when the inputs are not valid yet */
  minutes: number | null;
  /** Small text next to the label, e.g. "5 shifts" */
  badge?: string;
  onReset: () => void;
}

// The big result card shared by all 4 modes.
export function ResultBox({ label, minutes, badge, onReset }: ResultBoxProps) {
  const [copied, setCopied] = useState(false);
  const valid = minutes !== null;
  const hoursMinutes = valid ? formatDuration(minutes) : '–';
  const decimal = valid ? String(toDecimalHours(minutes)) : '–';

  async function copy() {
    if (!valid) return;
    try {
      await navigator.clipboard.writeText(`${hoursMinutes} (${decimal} hours)`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked (old browser, no HTTPS): fail silently.
    }
  }

  return (
    <div className="flex flex-col gap-md rounded-md border border-outline-variant bg-surface-low p-lg sm:flex-row sm:items-center sm:justify-between sm:gap-lg dark:bg-surface-container">
      <div className="flex flex-col gap-xs">
        <div className="flex items-center justify-between gap-sm sm:justify-start">
          <span className="label">{label}</span>
          {badge && <span className="text-label-md text-outline">{badge}</span>}
        </div>
        {/* aria-live: screen readers announce the new total when it changes */}
        <div aria-live="polite" className="flex flex-col gap-xs sm:flex-row sm:items-baseline sm:gap-lg">
          <p className="text-display-sm tabular-nums text-primary sm:text-display-lg">{hoursMinutes}</p>
          <p className="text-body-md tabular-nums text-on-surface-variant sm:text-body-lg">
            Decimal hours: <span className="text-title-md text-on-surface sm:text-title-lg">{decimal}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-sm border-t border-outline-variant pt-md sm:flex sm:shrink-0 sm:border-0 sm:pt-0">
        <button type="button" onClick={copy} disabled={!valid} className="btn-primary disabled:opacity-50">
          <Icon name={copied ? 'check' : 'contentCopy'} size={18} />
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button type="button" onClick={onReset} className="btn-secondary">
          <Icon name="restartAlt" size={18} />
          Reset
        </button>
      </div>
    </div>
  );
}
