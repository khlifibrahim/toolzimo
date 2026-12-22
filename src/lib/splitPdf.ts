// Split one PDF into several, in the browser, with pdf-lib.
// The visitor types page ranges like "1-3, 5, 8-10"; each range becomes its own
// PDF, or all the chosen pages go into one PDF when `combine` is on.
import { loadPdfLib, openPdf, type PdfInput } from './pdfCore';

/** A run of pages, counted from 1 like the visitor sees them. Both ends included. */
export interface PageRange {
  from: number;
  to: number;
}

/** Thrown when the typed ranges can't be used. The message is shown as is. */
export class RangeInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RangeInputError';
  }
}

// "1-3", "1 - 3", "1–3" (en dash) and "8-" (page 8 to the end) are all accepted.
const PART = /^(\d+)\s*(?:[-–—]\s*(\d*))?$/;

/**
 * "1-3, 5, 8-" on a 10-page PDF -> [{1,3}, {5,5}, {8,10}]
 * Empty parts ("1,,3" or a trailing comma) are skipped.
 */
export function parseRanges(input: string, pageCount: number): PageRange[] {
  const parts = input
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    throw new RangeInputError('Type the pages you want, for example 1-3, 5.');
  }

  return parts.map((part) => {
    const match = PART.exec(part);
    if (!match) {
      throw new RangeInputError(`"${part}" is not a page or a range. Use numbers like 1-3, 5.`);
    }
    const from = Number(match[1]);
    const hasDash = match[2] !== undefined;
    // "8-" with nothing after the dash means "to the last page".
    const to = hasDash ? (match[2] === '' ? pageCount : Number(match[2])) : from;

    if (from === 0 || to === 0) {
      throw new RangeInputError('Pages start at 1, not 0.');
    }
    const highest = Math.max(from, to);
    if (highest > pageCount) {
      throw new RangeInputError(
        `Page ${highest} doesn't exist: this PDF has ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}.`,
      );
    }
    if (from > to) {
      throw new RangeInputError(`"${part}" goes backwards. Did you mean ${to}-${from}?`);
    }
    return { from, to };
  });
}

/** {1,3} -> "Pages 1–3", {5,5} -> "Page 5" */
export function rangeLabel(range: PageRange): string {
  return range.from === range.to ? `Page ${range.from}` : `Pages ${range.from}–${range.to}`;
}

/** How many pages the ranges add up to (a page typed twice counts twice). */
export function totalPagesIn(ranges: PageRange[]): number {
  return ranges.reduce((sum, r) => sum + (r.to - r.from + 1), 0);
}

export interface SplitResult {
  /** File name for the download, e.g. "report_pages-1-3.pdf" */
  fileName: string;
  /** Shown on the result row, e.g. "Pages 1–3" */
  label: string;
  pageCount: number;
  bytes: Uint8Array;
}

/** "Report.PDF" -> "Report" */
function baseName(fileName: string): string {
  return fileName.replace(/\.pdf$/i, '') || 'document';
}

function rangeSuffix(range: PageRange): string {
  return range.from === range.to ? `page-${range.from}` : `pages-${range.from}-${range.to}`;
}

/** Page numbers (from 1) -> pdf-lib page indices (from 0), in the typed order. */
function indicesOf(ranges: PageRange[]): number[] {
  return ranges.flatMap((r) => Array.from({ length: r.to - r.from + 1 }, (_, i) => r.from - 1 + i));
}

export async function splitPdf(
  file: PdfInput,
  ranges: PageRange[],
  options: { combine: boolean } = { combine: false },
): Promise<SplitResult[]> {
  const { PDFDocument } = await loadPdfLib();
  // Open the source once; every output copies its pages from it.
  const source = await openPdf(file.bytes, file.name);
  const base = baseName(file.name);

  // Each group becomes one output file.
  const groups = options.combine ? [ranges] : ranges.map((r) => [r]);

  const results: SplitResult[] = [];
  for (const group of groups) {
    const out = await PDFDocument.create();
    out.setTitle(`${base} (${group.map(rangeLabel).join(', ')})`);
    out.setProducer('Toolzimo (toolzimo.vercel.app)');
    // copyPages brings each page with everything it needs (fonts, images...).
    const pages = await out.copyPages(source, indicesOf(group));
    pages.forEach((page) => out.addPage(page));

    const single = group.length === 1;
    results.push({
      fileName: `${base}_${single ? rangeSuffix(group[0]) : 'selected-pages'}.pdf`,
      label: single ? rangeLabel(group[0]) : `${totalPagesIn(group)} selected pages`,
      pageCount: pages.length,
      bytes: await out.save(),
    });
  }
  return results;
}
