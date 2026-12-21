// The Merge PDF island: add PDFs, put them in order, download one merged file.
// Files are read in the browser; nothing is uploaded.
import { useState } from 'react';
import { downloadBytes } from '../../lib/imageLoad';
import { PdfReadError, countPages, formatFileSize, mergePdfs } from '../../lib/mergePdf';
import { Icon } from '../ui/Icon';
import { DropZone } from './DropZone';
import { SortableList, type SortableItem } from './SortableList';

interface PdfItem extends SortableItem {
  bytes: Uint8Array;
  size: number;
  pages: number;
}

type Status = { kind: 'idle' } | { kind: 'reading' } | { kind: 'merging' } | { kind: 'error'; message: string };

function isPdf(file: File) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

export default function MergePdf() {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function addFiles(files: File[]) {
    const pdfs = files.filter(isPdf);
    const problems: string[] = [];
    if (pdfs.length < files.length) problems.push('Only PDF files can be merged.');

    setStatus({ kind: 'reading' });
    const added: PdfItem[] = [];
    // Read each file now, so locked or broken PDFs are caught right away.
    for (const file of pdfs) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      try {
        const pages = await countPages(bytes, file.name);
        added.push({ id: crypto.randomUUID(), name: file.name, bytes, size: file.size, pages });
      } catch (error) {
        problems.push(error instanceof PdfReadError ? error.message : `"${file.name}" could not be read.`);
      }
    }
    setItems((current) => [...current, ...added]);
    setStatus(problems.length ? { kind: 'error', message: problems.join(' ') } : { kind: 'idle' });
  }

  async function merge() {
    setStatus({ kind: 'merging' });
    try {
      const merged = await mergePdfs(items);
      downloadBytes(merged, 'toolzimo-merged.pdf', 'application/pdf');
      setStatus({ kind: 'idle' });
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'Something went wrong.' });
    }
  }

  const totalPages = items.reduce((sum, i) => sum + i.pages, 0);
  const busy = status.kind === 'reading' || status.kind === 'merging';

  return (
    <article className="card flex flex-col gap-lg p-md sm:p-xl">
      <DropZone
        accept="application/pdf,.pdf"
        title={items.length ? 'Add more PDFs' : 'Choose PDF files or drop them here'}
        hint="Your files never leave your device."
        compact={items.length > 0}
        onFiles={addFiles}
      />

      {items.length > 0 && (
        <>
          <div className="flex items-center justify-between gap-sm">
            <h2 className="text-title-md text-on-surface">
              {items.length} {items.length === 1 ? 'file' : 'files'}, {totalPages} {totalPages === 1 ? 'page' : 'pages'}
              <span className="ml-sm hidden text-body-md text-on-surface-variant sm:inline">Drag to reorder</span>
            </h2>
            <button
              type="button"
              onClick={() => {
                setItems([]);
                setStatus({ kind: 'idle' });
              }}
              className="cursor-pointer text-label-lg text-on-surface-variant hover:text-error"
            >
              Remove all
            </button>
          </div>

          <SortableList
            items={items}
            noun="file"
            onChange={setItems}
            onRemove={(id) => setItems((current) => current.filter((i) => i.id !== id))}
            renderPreview={(item) => (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-xs p-sm text-center">
                <Icon name="pictureAsPdf" size={44} className="text-primary" />
                <span className="text-title-md text-on-surface">
                  {item.pages} {item.pages === 1 ? 'page' : 'pages'}
                </span>
                <span className="text-label-md text-on-surface-variant">{formatFileSize(item.size)}</span>
              </div>
            )}
          />

          <button
            type="button"
            onClick={merge}
            disabled={busy || items.length < 2}
            className="btn-primary min-h-12 text-title-md disabled:opacity-60"
          >
            <Icon name="merge" />
            {status.kind === 'merging' ? 'Merging...' : 'Merge PDF'}
          </button>
          {items.length < 2 && (
            <p className="-mt-sm text-center text-body-md text-on-surface-variant">Add at least 2 PDF files to merge.</p>
          )}
        </>
      )}

      <p aria-live="polite" className={status.kind === 'error' ? 'text-body-md text-error' : 'sr-only'}>
        {status.kind === 'error' ? status.message : status.kind === 'reading' ? 'Reading files...' : ''}
      </p>
    </article>
  );
}
