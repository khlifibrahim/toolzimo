// The Split PDF island: choose one PDF, type page ranges, download the pieces.
// The file is read in the browser; nothing is uploaded.
import { useId, useMemo, useState } from 'react';
import { downloadBytes } from '../../lib/imageLoad';
import { PdfReadError, countPages, formatFileSize, isPdfFile } from '../../lib/pdfCore';
import {
  RangeInputError,
  parseRanges,
  rangeLabel,
  splitPdf,
  totalPagesIn,
  type PageRange,
  type SplitResult,
} from '../../lib/splitPdf';
import { Icon } from '../ui/Icon';
import { DropZone } from './DropZone';

interface LoadedPdf {
  name: string;
  bytes: Uint8Array;
  size: number;
  pages: number;
}

type Status = { kind: 'idle' } | { kind: 'reading' } | { kind: 'splitting' } | { kind: 'error'; message: string };

/** The typed ranges, checked live: either usable ranges or the message to show. */
type Parsed = { ok: true; ranges: PageRange[] } | { ok: false; message: string } | null;

export default function SplitPdf() {
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [rangesText, setRangesText] = useState('');
  const [combine, setCombine] = useState(false);
  const [results, setResults] = useState<SplitResult[]>([]);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const rangesId = useId();
  const rangesHelpId = useId();

  // Check the ranges on every keystroke, so mistakes show before the click.
  const parsed: Parsed = useMemo(() => {
    if (!pdf || rangesText.trim() === '') return null;
    try {
      return { ok: true, ranges: parseRanges(rangesText, pdf.pages) };
    } catch (error) {
      return { ok: false, message: error instanceof RangeInputError ? error.message : 'Check the page numbers.' };
    }
  }, [pdf, rangesText]);

  async function addFiles(files: File[]) {
    const file = files.find(isPdfFile);
    if (!file) {
      setStatus({ kind: 'error', message: 'Only PDF files can be split.' });
      return;
    }
    setStatus({ kind: 'reading' });
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      const pages = await countPages(bytes, file.name);
      setPdf({ name: file.name, bytes, size: file.size, pages });
      setRangesText('');
      setResults([]);
      setStatus(
        files.length > 1
          ? { kind: 'error', message: `Split PDF works on one file at a time, so only "${file.name}" was added.` }
          : { kind: 'idle' },
      );
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof PdfReadError ? error.message : `"${file.name}" could not be read.` });
    }
  }

  function startOver() {
    setPdf(null);
    setRangesText('');
    setCombine(false);
    setResults([]);
    setStatus({ kind: 'idle' });
  }

  async function split() {
    if (!pdf || !parsed?.ok) return;
    setStatus({ kind: 'splitting' });
    try {
      const output = await splitPdf(pdf, parsed.ranges, { combine });
      setResults(output);
      setStatus({ kind: 'idle' });
      // One file: download it right away. Several: one button each, because
      // browsers block a page that starts many downloads at once.
      if (output.length === 1) downloadBytes(output[0].bytes, output[0].fileName, 'application/pdf');
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'Something went wrong.' });
    }
  }

  const busy = status.kind === 'reading' || status.kind === 'splitting';
  const outputCount = parsed?.ok ? (combine ? 1 : parsed.ranges.length) : 0;

  return (
    <article className="card flex flex-col gap-lg p-md sm:p-xl">
      {!pdf && (
        <DropZone
          accept="application/pdf,.pdf"
          title="Choose a PDF file or drop it here"
          hint="Your file never leaves your device."
          multiple={false}
          onFiles={addFiles}
        />
      )}

      {pdf && (
        <>
          {/* The chosen file */}
          <div className="flex items-center gap-md rounded-md border border-outline-variant bg-surface-low p-md dark:bg-surface-container">
            <Icon name="pictureAsPdf" size={36} className="text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-title-md text-on-surface">{pdf.name}</p>
              <p className="text-body-md text-on-surface-variant">
                {pdf.pages} {pdf.pages === 1 ? 'page' : 'pages'} · {formatFileSize(pdf.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={startOver}
              className="cursor-pointer text-label-lg text-on-surface-variant hover:text-error"
            >
              Change file
            </button>
          </div>

          {/* The pages to keep */}
          <div className="flex flex-col gap-xs">
            <label htmlFor={rangesId} className="text-title-md text-on-surface">
              Pages to split
            </label>
            <input
              id={rangesId}
              type="text"
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              value={rangesText}
              placeholder={pdf.pages > 1 ? `e.g. 1-${Math.min(3, pdf.pages)}, ${pdf.pages}` : 'e.g. 1'}
              aria-describedby={rangesHelpId}
              aria-invalid={parsed?.ok === false}
              onChange={(e) => {
                setRangesText(e.target.value);
                setResults([]);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !busy) split();
              }}
              className={`input ${parsed?.ok === false ? 'border-error focus:border-error' : ''}`}
            />
            <p
              id={rangesHelpId}
              aria-live="polite"
              className={`text-body-md ${parsed?.ok === false ? 'text-error' : 'text-on-surface-variant'}`}
            >
              {parsed === null &&
                'Separate ranges with commas. "8-" means page 8 to the end.'}
              {parsed?.ok === false && parsed.message}
              {parsed?.ok === true &&
                (combine
                  ? `You'll get 1 PDF with ${totalPagesIn(parsed.ranges)} ${totalPagesIn(parsed.ranges) === 1 ? 'page' : 'pages'}.`
                  : (
                    <>
                      You'll get {parsed.ranges.length} {parsed.ranges.length === 1 ? 'PDF' : 'PDFs'}:{' '}
                      {parsed.ranges.map((range, i) => (
                        // nowrap keeps "Pages 8–10" on one line on small phones
                        <span key={i} className="whitespace-nowrap">
                          {rangeLabel(range)}
                          {i < parsed.ranges.length - 1 ? ', ' : '.'}
                        </span>
                      ))}
                    </>
                  ))}
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-sm">
            <input
              type="checkbox"
              checked={combine}
              onChange={(e) => {
                setCombine(e.target.checked);
                setResults([]);
              }}
              className="mt-[3px] size-5 shrink-0 cursor-pointer accent-primary"
            />
            <span className="text-body-lg text-on-surface">
              Put all selected pages in one PDF
              <span className="block text-body-md text-on-surface-variant">To pull a few pages out of a big file.</span>
            </span>
          </label>

          <button
            type="button"
            onClick={split}
            disabled={busy || !parsed?.ok}
            className="btn-primary min-h-12 text-title-md disabled:opacity-60"
          >
            <Icon name="callSplit" />
            {status.kind === 'splitting'
              ? 'Splitting...'
              : outputCount > 1
                ? `Split into ${outputCount} PDFs`
                : 'Split PDF'}
          </button>

          {/* The results */}
          {results.length > 0 && (
            <section aria-label="Your files" className="flex flex-col gap-sm">
              <h2 className="text-title-md text-on-surface">
                {results.length === 1 ? 'Your PDF is ready' : `Your ${results.length} PDFs are ready`}
              </h2>
              {results.length === 1 && (
                <p className="-mt-xs text-body-md text-on-surface-variant">
                  The download started. If it didn't, use the button below.
                </p>
              )}
              <ul className="flex flex-col gap-sm">
                {results.map((result) => (
                  <li
                    key={result.fileName}
                    className="flex items-center gap-md rounded-md border border-outline-variant bg-surface-lowest p-sm ps-md dark:bg-surface-low"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-title-md text-on-surface">{result.label}</p>
                      <p className="truncate text-body-md text-on-surface-variant">
                        {result.fileName} · {formatFileSize(result.bytes.length)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBytes(result.bytes, result.fileName, 'application/pdf')}
                      className="btn-tonal shrink-0"
                      aria-label={`Download ${result.label}`}
                    >
                      <Icon name="download" />
                      <span className="hidden sm:inline">Download</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <p aria-live="polite" className={status.kind === 'error' ? 'text-body-md text-error' : 'sr-only'}>
        {status.kind === 'error' ? status.message : status.kind === 'reading' ? 'Reading file...' : ''}
      </p>
    </article>
  );
}
