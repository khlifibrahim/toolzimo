// Browser-only helpers: turn a File from <input type="file"> into a PdfImage.
import type { PdfImage } from './imageToPdf';

/** Very large photos make huge PDFs; 4000 px on the long side is plenty for print. */
const MAX_SIDE = 4000;

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/heic', 'image/heif'];

export function isAcceptedImage(file: File): boolean {
  return ACCEPTED_TYPES.includes(file.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name);
}

/**
 * PNG files are embedded as they are (keeps transparency and sharp text).
 * Everything else is redrawn on a <canvas> and saved as JPEG. That step:
 *  - applies the EXIF rotation of phone photos (otherwise they appear sideways),
 *  - converts formats pdf-lib can't read (WebP, GIF, BMP, HEIC in Safari),
 *  - shrinks giant photos to MAX_SIDE.
 */
export async function prepareImage(file: File): Promise<PdfImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    if (file.type === 'image/png' && scale === 1) {
      return { bytes: new Uint8Array(await file.arrayBuffer()), type: 'png', width, height };
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    // JPEG has no transparency: paint a white background first.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    if (!blob) throw new Error('Could not convert the image');
    return { bytes: new Uint8Array(await blob.arrayBuffer()), type: 'jpg', width, height };
  } finally {
    bitmap.close(); // free the decoded pixels right away
  }
}

/** Trigger a browser download of some bytes. */
export function downloadBytes(bytes: Uint8Array, fileName: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Give the browser a moment to start the download before freeing the memory.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
