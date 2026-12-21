// Merge several PDFs into one, in the browser, with pdf-lib.

/** Thrown with a message the visitor can read. */
export class PdfReadError extends Error {
  constructor(
    message: string,
    readonly reason: 'locked' | 'invalid',
  ) {
    super(message);
    this.name = 'PdfReadError';
  }
}

async function loadPdfLib() {
  // Dynamic import: pdf-lib is downloaded only when it is first needed.
  return import('pdf-lib');
}

/** Open a PDF, turning pdf-lib's errors into clear ones. */
async function open(bytes: Uint8Array, fileName: string) {
  const { PDFDocument } = await loadPdfLib();
  let doc;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (error) {
    // pdf-lib throws EncryptedPDFError for password-protected files.
    if (error instanceof Error && /encrypt/i.test(error.message + error.name)) {
      throw new PdfReadError(`"${fileName}" is password-protected. Unlock it first, then try again.`, 'locked');
    }
    throw new PdfReadError(`"${fileName}" is not a valid PDF file.`, 'invalid');
  }
  // Some locked files still open; refuse them, or the merged pages would be blank.
  if (doc.isEncrypted) {
    throw new PdfReadError(`"${fileName}" is password-protected. Unlock it first, then try again.`, 'locked');
  }
  return doc;
}

/** Read a PDF just enough to know its page count (used for the file cards). */
export async function countPages(bytes: Uint8Array, fileName = 'This file'): Promise<number> {
  const doc = await open(bytes, fileName);
  return doc.getPageCount();
}

export interface PdfInput {
  name: string;
  bytes: Uint8Array;
}

/** All pages of every file, in the given order, in one new PDF. */
export async function mergePdfs(files: PdfInput[]): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const merged = await PDFDocument.create();
  merged.setTitle('Merged PDF');
  merged.setProducer('Toolzimo (toolzimo.vercel.app)');

  for (const file of files) {
    const source = await open(file.bytes, file.name);
    // copyPages brings each page with everything it needs (fonts, images...).
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }

  return merged.save();
}

/** 1536 -> "1.5 KB", 2_500_000 -> "2.4 MB" */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
