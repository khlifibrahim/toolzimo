import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { ENCRYPTED_PDF } from './__fixtures__/pdfs';
import { mergePdfs } from './mergePdf';
import { PdfReadError, countPages, formatFileSize } from './pdfCore';

/** Build a test PDF whose pages have the given widths (so we can check order). */
async function makePdf(widths: number[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  widths.forEach((w) => doc.addPage([w, 500]));
  return doc.save();
}

describe('mergePdfs', () => {
  it('keeps every page, file by file, in the given order', async () => {
    const a = await makePdf([100, 110]);
    const b = await makePdf([200]);
    const c = await makePdf([300, 310, 320]);
    const merged = await PDFDocument.load(
      await mergePdfs([
        { name: 'b.pdf', bytes: b },
        { name: 'a.pdf', bytes: a },
        { name: 'c.pdf', bytes: c },
      ]),
    );
    expect(merged.getPages().map((p) => p.getWidth())).toEqual([200, 100, 110, 300, 310, 320]);
  });

  it('rejects a password-protected PDF with a clear message', async () => {
    const locked = Uint8Array.from(Buffer.from(ENCRYPTED_PDF, 'base64'));
    const ok = await makePdf([100]);
    await expect(
      mergePdfs([
        { name: 'ok.pdf', bytes: ok },
        { name: 'secret.pdf', bytes: locked },
      ]),
    ).rejects.toMatchObject({ reason: 'locked', message: expect.stringContaining('secret.pdf') });
  });

  it('rejects a file that is not a PDF', async () => {
    const junk = new TextEncoder().encode('hello, I am not a PDF');
    await expect(mergePdfs([{ name: 'notes.txt', bytes: junk }])).rejects.toBeInstanceOf(PdfReadError);
  });
});

describe('countPages', () => {
  it('counts pages', async () => {
    expect(await countPages(await makePdf([100, 100, 100]))).toBe(3);
  });
});

describe('formatFileSize', () => {
  it('uses B, KB and MB', () => {
    expect(formatFileSize(500)).toBe('500 B');
    expect(formatFileSize(1536)).toBe('1.5 KB');
    expect(formatFileSize(2_500_000)).toBe('2.4 MB');
  });
});
