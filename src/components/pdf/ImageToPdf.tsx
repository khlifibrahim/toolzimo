// The Image to PDF island: pick images, reorder them, choose options, download.
// Nothing is uploaded: files are read and turned into a PDF in the browser.
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { downloadBytes, isAcceptedImage, prepareImage } from '../../lib/imageLoad';
import { createPdf, type Margin, type Orientation, type PageSize, type PdfOptions } from '../../lib/imageToPdf';
import { Icon } from '../ui/Icon';
import { SortableList, type ImageItem } from './SortableList';

type Status = { kind: 'idle' } | { kind: 'working'; done: number } | { kind: 'error'; message: string };

export default function ImageToPdf() {
  const [items, setItems] = useState<ImageItem[]>([]);
  const [options, setOptions] = useState<PdfOptions>({ pageSize: 'a4', orientation: 'auto', margin: 'small' });
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [dragOver, setDragOver] = useState(false);
  const files = useRef(new Map<string, File>()); // id -> File (not needed for rendering)
  const inputRef = useRef<HTMLInputElement>(null);

  // Free the preview URLs when the component goes away.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  function addFiles(list: FileList | File[]) {
    const accepted = Array.from(list).filter(isAcceptedImage);
    const skipped = Array.from(list).length - accepted.length;
    const newItems = accepted.map((file) => {
      const id = crypto.randomUUID();
      files.current.set(id, file);
      return { id, name: file.name, url: URL.createObjectURL(file) };
    });
    setItems((current) => [...current, ...newItems]);
    setStatus(
      skipped > 0
        ? { kind: 'error', message: `${skipped} file${skipped > 1 ? 's were' : ' was'} skipped: only images are supported.` }
        : { kind: 'idle' },
    );
  }

  function remove(id: string) {
    setItems((current) => {
      const item = current.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.url);
      files.current.delete(id);
      return current.filter((i) => i.id !== id);
    });
  }

  function clearAll() {
    items.forEach((i) => URL.revokeObjectURL(i.url));
    files.current.clear();
    setItems([]);
    setStatus({ kind: 'idle' });
  }

  async function makePdf() {
    setStatus({ kind: 'working', done: 0 });
    try {
      const images = [];
      for (const [index, item] of items.entries()) {
        try {
          images.push(await prepareImage(files.current.get(item.id)!));
        } catch {
          throw new Error(`"${item.name}" could not be read. HEIC photos only work in Safari; try a JPG copy.`);
        }
        setStatus({ kind: 'working', done: index + 1 });
      }
      const pdf = await createPdf(images, options);
      downloadBytes(pdf, 'toolzimo-images.pdf', 'application/pdf');
      setStatus({ kind: 'idle' });
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'Something went wrong.' });
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragOver(false);
    if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
  }

  const working = status.kind === 'working';

  return (
    <article className="card flex flex-col gap-lg p-md sm:p-xl">
      {/* Drop zone: a <label> so a click or tap opens the file picker */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-sm rounded-md border-2 border-dashed px-md text-center transition-colors duration-150 ${
          items.length ? 'py-lg' : 'py-2xl'
        } ${dragOver ? 'border-primary bg-primary-container' : 'border-outline-variant bg-surface-low hover:border-primary dark:bg-surface-container'}`}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
          <Icon name="upload" size={26} />
        </span>
        <span className="text-title-md text-on-surface">{items.length ? 'Add more images' : 'Choose images or drop them here'}</span>
        <span className="text-body-md text-on-surface-variant">JPG, PNG, WebP. Your files never leave your device.</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = ''; // allow picking the same file again
          }}
        />
      </label>

      {items.length > 0 && (
        <>
          <div className="flex items-center justify-between gap-sm">
            <h2 className="text-title-md text-on-surface">
              {items.length} {items.length === 1 ? 'page' : 'pages'}
              <span className="ml-sm hidden text-body-md text-on-surface-variant sm:inline">Drag to reorder</span>
            </h2>
            <button type="button" onClick={clearAll} className="cursor-pointer text-label-lg text-on-surface-variant hover:text-error">
              Remove all
            </button>
          </div>

          <SortableList items={items} onChange={setItems} onRemove={remove} />

          <div className="grid grid-cols-1 gap-sm sm:grid-cols-3 sm:gap-md">
            <OptionSelect
              label="Page size"
              value={options.pageSize}
              onChange={(pageSize) => setOptions({ ...options, pageSize })}
              choices={[
                ['a4', 'A4'],
                ['letter', 'US Letter'],
                ['fit', 'Same as image'],
              ]}
            />
            <OptionSelect
              label="Orientation"
              value={options.orientation}
              disabled={options.pageSize === 'fit'}
              onChange={(orientation) => setOptions({ ...options, orientation })}
              choices={[
                ['auto', 'Auto (follow each image)'],
                ['portrait', 'Portrait'],
                ['landscape', 'Landscape'],
              ]}
            />
            <OptionSelect
              label="Margin"
              value={options.margin}
              onChange={(margin) => setOptions({ ...options, margin })}
              choices={[
                ['none', 'No margin'],
                ['small', 'Small (10 mm)'],
              ]}
            />
          </div>

          <button type="button" onClick={makePdf} disabled={working} className="btn-primary min-h-12 text-title-md disabled:opacity-60">
            <Icon name="download" />
            {working ? `Preparing page ${Math.min(status.done + 1, items.length)} of ${items.length}...` : 'Create PDF'}
          </button>
        </>
      )}

      <p aria-live="polite" className={status.kind === 'error' ? 'text-body-md text-error' : 'sr-only'}>
        {status.kind === 'error' ? status.message : ''}
      </p>
    </article>
  );
}

interface OptionSelectProps<T extends string> {
  label: string;
  value: T;
  choices: [T, string][];
  onChange: (value: T) => void;
  disabled?: boolean;
}

function OptionSelect<T extends string>({ label, value, choices, onChange, disabled }: OptionSelectProps<T>) {
  return (
    <label className="flex flex-col gap-xs">
      <span className="label">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
        className="input disabled:opacity-50"
      >
        {choices.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
