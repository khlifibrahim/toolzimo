// Merge several PDFs into one, in the browser, with pdf-lib.
// Opening files and error messages live in pdfCore.ts, shared with Split PDF.
import { loadPdfLib, openPdf, type PdfInput } from './pdfCore';

/** All pages of every file, in the given order, in one new PDF. */
export async function mergePdfs(files: PdfInput[]): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const merged = await PDFDocument.create();
  merged.setTitle('Merged PDF');
  merged.setProducer('Toolzimo (toolzimo.vercel.app)');

  for (const file of files) {
    const source = await openPdf(file.bytes, file.name);
    // copyPages brings each page with everything it needs (fonts, images...).
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }

  return merged.save();
}
