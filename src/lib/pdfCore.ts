// Shared PDF helpers used by every PDF tool (Merge PDF, Split PDF...).
// Everything runs in the browser with pdf-lib; nothing is uploaded.
import type { PDFDocument } from 'pdf-lib';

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

export interface PdfInput {
  name: string;
  bytes: Uint8Array;
}

/** Dynamic import: pdf-lib is downloaded only when it is first needed. */
export async function loadPdfLib() {
  return import('pdf-lib');
}

/** Open a PDF, turning pdf-lib's errors into clear ones. */
export async function openPdf(bytes: Uint8Array, fileName: string): Promise<PDFDocument> {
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
  // Some locked files still open; refuse them, or the new pages would be blank.
  if (doc.isEncrypted) {
    throw new PdfReadError(`"${fileName}" is password-protected. Unlock it first, then try again.`, 'locked');
  }
  return doc;
}

/** Read a PDF just enough to know its page count (used for the file cards). */
export async function countPages(bytes: Uint8Array, fileName = 'This file'): Promise<number> {
  const doc = await openPdf(bytes, fileName);
  return doc.getPageCount();
}

/** True for a PDF picked or dropped by the visitor. */
export function isPdfFile(file: { type: string; name: string }): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

/** 1536 -> "1.5 KB", 2_500_000 -> "2.4 MB" */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
