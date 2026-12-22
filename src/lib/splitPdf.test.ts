import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { ENCRYPTED_PDF } from './__fixtures__/pdfs';
import { PdfReadError } from './pdfCore';
import { RangeInputError, parseRanges, rangeLabel, splitPdf, totalPagesIn } from './splitPdf';

/** A test PDF whose page N is N*10 points wide, so we can tell pages apart. */
async function makePdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let n = 1; n <= pageCount; n++) doc.addPage([n * 10, 500]);
  return doc.save();
}

/** The page numbers inside an output PDF, read back from their widths. */
async function pageNumbers(bytes: Uint8Array): Promise<number[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((p) => Math.round(p.getWidth() / 10));
}

describe('parseRanges', () => {
  it('reads single pages and ranges', () => {
    expect(parseRanges('1-3, 5, 8-10', 10)).toEqual([
      { from: 1, to: 3 },
      { from: 5, to: 5 },
      { from: 8, to: 10 },
    ]);
  });

  it('accepts spaces, en dashes and semicolons', () => {
    expect(parseRanges(' 1 – 3 ; 4 ', 10)).toEqual([
      { from: 1, to: 3 },
      { from: 4, to: 4 },
    ]);
  });

  it('reads "8-" as page 8 to the last page', () => {
    expect(parseRanges('8-', 12)).toEqual([{ from: 8, to: 12 }]);
  });

  it('skips empty parts like "1,,3" and a trailing comma', () => {
    expect(parseRanges('1,,3,', 5)).toEqual([
      { from: 1, to: 1 },
      { from: 3, to: 3 },
    ]);
  });

  it('accepts a one-page range like "3-3"', () => {
    expect(parseRanges('3-3', 5)).toEqual([{ from: 3, to: 3 }]);
  });

  it('refuses a range that goes backwards and suggests the fix', () => {
    expect(() => parseRanges('5-3', 10)).toThrow('Did you mean 3-5?');
  });

  it('refuses page 0', () => {
    expect(() => parseRanges('0-2', 10)).toThrow('Pages start at 1');
  });

  it('refuses a page past the end and says how many pages there are', () => {
    expect(() => parseRanges('12', 10)).toThrow("Page 12 doesn't exist: this PDF has 10 pages.");
    expect(() => parseRanges('1-2', 1)).toThrow('this PDF has 1 page.');
  });

  it('refuses words and odd input', () => {
    expect(() => parseRanges('abc', 10)).toThrow(RangeInputError);
    expect(() => parseRanges('1-2-3', 10)).toThrow(RangeInputError);
    expect(() => parseRanges('-3', 10)).toThrow(RangeInputError);
  });

  it('asks for pages when the box is empty', () => {
    expect(() => parseRanges('  , ', 10)).toThrow('Type the pages you want');
  });
});

describe('rangeLabel and totalPagesIn', () => {
  it('labels one page and several pages', () => {
    expect(rangeLabel({ from: 5, to: 5 })).toBe('Page 5');
    expect(rangeLabel({ from: 1, to: 3 })).toBe('Pages 1–3');
  });

  it('adds up the pages', () => {
    expect(totalPagesIn([{ from: 1, to: 3 }, { from: 5, to: 5 }])).toBe(4);
  });
});

describe('splitPdf', () => {
  it('makes one PDF per range, with the right pages and names', async () => {
    const bytes = await makePdf(10);
    const results = await splitPdf({ name: 'Report.pdf', bytes }, parseRanges('1-3, 5, 8-10', 10));

    expect(results.map((r) => r.fileName)).toEqual([
      'Report_pages-1-3.pdf',
      'Report_page-5.pdf',
      'Report_pages-8-10.pdf',
    ]);
    expect(results.map((r) => r.label)).toEqual(['Pages 1–3', 'Page 5', 'Pages 8–10']);
    expect(await pageNumbers(results[0].bytes)).toEqual([1, 2, 3]);
    expect(await pageNumbers(results[1].bytes)).toEqual([5]);
    expect(await pageNumbers(results[2].bytes)).toEqual([8, 9, 10]);
  });

  it('puts all chosen pages in one PDF, in the typed order, when combine is on', async () => {
    const bytes = await makePdf(10);
    const results = await splitPdf({ name: 'scan.PDF', bytes }, parseRanges('8-9, 2', 10), { combine: true });

    expect(results).toHaveLength(1);
    expect(results[0].fileName).toBe('scan_selected-pages.pdf');
    expect(results[0].label).toBe('3 selected pages');
    expect(results[0].pageCount).toBe(3);
    expect(await pageNumbers(results[0].bytes)).toEqual([8, 9, 2]);
  });

  it('leaves the original pages untouched', async () => {
    const bytes = await makePdf(4);
    const before = bytes.slice();
    await splitPdf({ name: 'a.pdf', bytes }, parseRanges('2', 4));
    expect(bytes).toEqual(before);
  });

  it('rejects a password-protected PDF with a clear message', async () => {
    const locked = Uint8Array.from(Buffer.from(ENCRYPTED_PDF, 'base64'));
    await expect(splitPdf({ name: 'secret.pdf', bytes: locked }, [{ from: 1, to: 1 }])).rejects.toMatchObject({
      reason: 'locked',
      message: expect.stringContaining('secret.pdf'),
    });
  });

  it('rejects a file that is not a PDF', async () => {
    const junk = new TextEncoder().encode('not a pdf');
    await expect(splitPdf({ name: 'notes.txt', bytes: junk }, [{ from: 1, to: 1 }])).rejects.toBeInstanceOf(
      PdfReadError,
    );
  });
});
