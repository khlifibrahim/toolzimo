// A file picker that also accepts drag and drop. It is a <label>, so a click
// or tap anywhere on it opens the system file picker.
import { useState, type ChangeEvent, type DragEvent } from 'react';
import { Icon } from '../ui/Icon';

interface DropZoneProps {
  /** Passed to <input accept>, e.g. "image/*" or "application/pdf" */
  accept: string;
  title: string;
  hint: string;
  /** Smaller padding once files have been added */
  compact?: boolean;
  /** false = one file at a time (Split PDF). Default: several files. */
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}

export function DropZone({ accept, title, hint, compact = false, multiple = true, onFiles }: DropZoneProps) {
  const [dragOver, setDragOver] = useState(false);

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragOver(false);
    if (event.dataTransfer.files.length) onFiles(Array.from(event.dataTransfer.files));
  }

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      className={`flex cursor-pointer flex-col items-center justify-center gap-sm rounded-md border-2 border-dashed px-md text-center transition-colors duration-150 ${
        compact ? 'py-lg' : 'py-2xl'
      } ${
        dragOver
          ? 'border-primary bg-primary-container'
          : 'border-outline-variant bg-surface-low hover:border-primary dark:bg-surface-container'
      }`}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
        <Icon name="upload" size={26} />
      </span>
      <span className="text-title-md text-on-surface">{title}</span>
      <span className="text-body-md text-on-surface-variant">{hint}</span>
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = ''; // allow picking the same file again
        }}
      />
    </label>
  );
}
