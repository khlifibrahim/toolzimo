// Builds a PDF from images, entirely in the browser (or in Node for tests).
// The layout math is kept separate from pdf-lib so it can be tested on its own.

export type PageSize = 'a4' | 'letter' | 'fit';
export type Orientation = 'auto' | 'portrait' | 'landscape';
export type Margin = 'none' | 'small';

export interface PdfOptions {
  pageSize: PageSize;
  orientation: Orientation;
  margin: Margin;
}

/** An image ready to embed: its bytes and pixel size. */
export interface PdfImage {
  bytes: Uint8Array;
  type: 'jpg' | 'png';
  width: number;
  height: number;
}

export interface Layout {
  pageWidth: number;
  pageHeight: number;
  /** Where the image is drawn, in PDF points (origin = bottom-left) */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** PDF sizes are in points: 1 pt = 1/72 inch. Portrait width x height. */
export const PAGE_SIZES = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
} as const;

/** Small margin: 10 mm, in points. */
const SMALL_MARGIN = (10 / 25.4) * 72;

/** Screen images are ~96 pixels per inch; PDF uses 72 points per inch. */
const PX_TO_PT = 72 / 96;

/** Where to put one image, given its pixel size and the options. */
export function computeLayout(imageWidth: number, imageHeight: number, options: PdfOptions): Layout {
  const margin = options.margin === 'small' ? SMALL_MARGIN : 0;

  // "Fit to image": the page takes the image's own size (plus margins).
  if (options.pageSize === 'fit') {
    const width = imageWidth * PX_TO_PT;
    const height = imageHeight * PX_TO_PT;
    return { pageWidth: width + 2 * margin, pageHeight: height + 2 * margin, x: margin, y: margin, width, height };
  }

  const base = PAGE_SIZES[options.pageSize];
  const landscape =
    options.orientation === 'landscape' || (options.orientation === 'auto' && imageWidth > imageHeight);
  const pageWidth = landscape ? base.height : base.width;
  const pageHeight = landscape ? base.width : base.height;

  // "Contain": scale the image as big as possible without cropping, then center it.
  const boxWidth = pageWidth - 2 * margin;
  const boxHeight = pageHeight - 2 * margin;
  const scale = Math.min(boxWidth / imageWidth, boxHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;

  return {
    pageWidth,
    pageHeight,
    x: (pageWidth - width) / 2,
    y: (pageHeight - height) / 2,
    width,
    height,
  };
}

/** One page per image, in the given order. Returns the PDF file bytes. */
export async function createPdf(images: PdfImage[], options: PdfOptions): Promise<Uint8Array> {
  // Dynamic import: pdf-lib (~200 KB) is downloaded only when a PDF is made,
  // so the page itself stays fast.
  const { PDFDocument } = await import('pdf-lib');

  const pdf = await PDFDocument.create();
  pdf.setTitle('Images to PDF');
  pdf.setProducer('Toolzimo (toolzimo.vercel.app)');

  for (const image of images) {
    const embedded = image.type === 'png' ? await pdf.embedPng(image.bytes) : await pdf.embedJpg(image.bytes);
    const layout = computeLayout(image.width, image.height, options);
    const page = pdf.addPage([layout.pageWidth, layout.pageHeight]);
    page.drawImage(embedded, { x: layout.x, y: layout.y, width: layout.width, height: layout.height });
  }

  return pdf.save();
}
