import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { JPG_20x40, PNG_40x20 } from './__fixtures__/images';
import { PAGE_SIZES, computeLayout, createPdf, type PdfOptions } from './imageToPdf';

const a4Auto: PdfOptions = { pageSize: 'a4', orientation: 'auto', margin: 'none' };
const bytes = (base64: string) => Uint8Array.from(Buffer.from(base64, 'base64'));

describe('computeLayout', () => {
  it('uses portrait A4 for a tall image and fills the width', () => {
    const l = computeLayout(1000, 2000, a4Auto);
    expect(l.pageWidth).toBe(PAGE_SIZES.a4.width);
    expect(l.pageHeight).toBe(PAGE_SIZES.a4.height);
    // Height is the limit: 841.89 / 2000 is smaller than 595.28 / 1000.
    expect(l.height).toBeCloseTo(PAGE_SIZES.a4.height);
    expect(l.x).toBeGreaterThan(0); // centered horizontally
  });

  it('turns the page to landscape for a wide image in auto mode', () => {
    const l = computeLayout(4000, 3000, a4Auto);
    expect(l.pageWidth).toBe(PAGE_SIZES.a4.height);
    expect(l.pageHeight).toBe(PAGE_SIZES.a4.width);
  });

  it('respects a forced orientation', () => {
    const l = computeLayout(4000, 3000, { ...a4Auto, orientation: 'portrait' });
    expect(l.pageWidth).toBeLessThan(l.pageHeight);
  });

  it('keeps the image ratio and stays inside the margins', () => {
    const l = computeLayout(1600, 900, { pageSize: 'letter', orientation: 'auto', margin: 'small' });
    expect(l.width / l.height).toBeCloseTo(1600 / 900);
    expect(l.x).toBeGreaterThanOrEqual(28);
    expect(l.y).toBeGreaterThanOrEqual(28);
    expect(l.x + l.width).toBeLessThanOrEqual(l.pageWidth - 28);
  });

  it('makes the page the size of the image in "fit" mode', () => {
    const l = computeLayout(960, 480, { pageSize: 'fit', orientation: 'auto', margin: 'none' });
    expect(l).toEqual({ pageWidth: 720, pageHeight: 360, x: 0, y: 0, width: 720, height: 360 });
  });
});

describe('createPdf', () => {
  it('makes one page per image, in order, with the right sizes', async () => {
    const pdfBytes = await createPdf(
      [
        { bytes: bytes(PNG_40x20), type: 'png', width: 40, height: 20 },
        { bytes: bytes(JPG_20x40), type: 'jpg', width: 20, height: 40 },
      ],
      a4Auto,
    );
    const doc = await PDFDocument.load(pdfBytes);
    const pages = doc.getPages().map((p) => p.getSize());
    expect(pages).toHaveLength(2);
    expect(pages[0].width).toBeGreaterThan(pages[0].height); // wide PNG -> landscape
    expect(pages[1].width).toBeLessThan(pages[1].height); // tall JPG -> portrait
  });
});
