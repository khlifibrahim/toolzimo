// A grid of cards that can be reordered by drag and drop (mouse, touch and
// keyboard), using dnd-kit. The parent owns the order; we only report moves.
// It is generic: each tool decides what the card's preview looks like with
// the `renderPreview` prop (a "render prop").
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ReactNode } from 'react';
import { Icon } from '../ui/Icon';

/** The minimum every card needs: a stable id and a name to show. */
export interface SortableItem {
  id: string;
  name: string;
}

interface SortableListProps<T extends SortableItem> {
  items: T[];
  onChange: (items: T[]) => void;
  onRemove: (id: string) => void;
  /** What to draw in the card's top area (also the drag handle) */
  renderPreview: (item: T, index: number) => ReactNode;
  /** Word used in labels, e.g. "page" or "file" */
  noun?: string;
}

export function SortableList<T extends SortableItem>({
  items,
  onChange,
  onRemove,
  renderPreview,
  noun = 'page',
}: SortableListProps<T>) {
  const sensors = useSensors(
    // A small move is needed before dragging starts, so taps on buttons still work.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // On phones, a long press starts the drag; a quick swipe still scrolls the page.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    onChange(arrayMove(items, from, to));
  }

  function move(index: number, by: number) {
    const to = index + by;
    if (to < 0 || to >= items.length) return;
    onChange(arrayMove(items, index, to));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
        <ol className="grid grid-cols-2 gap-sm sm:grid-cols-3 sm:gap-md lg:grid-cols-4">
          {items.map((item, index) => (
            <SortableThumb
              key={item.id}
              item={item}
              index={index}
              total={items.length}
              noun={noun}
              onMove={(by) => move(index, by)}
              onRemove={() => onRemove(item.id)}
            >
              {renderPreview(item, index)}
            </SortableThumb>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

interface ThumbProps {
  item: SortableItem;
  index: number;
  total: number;
  noun: string;
  onMove: (by: number) => void;
  onRemove: () => void;
  children: ReactNode;
}

const smallButton =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-sm text-on-surface-variant hover:bg-surface-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-30';

function SortableThumb({ item, index, total, noun, onMove, onRemove, children }: ThumbProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const n = index + 1;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-col overflow-hidden rounded-md border bg-surface-lowest dark:bg-surface-low ${
        isDragging ? 'relative z-10 border-primary shadow-lg' : 'border-outline-variant'
      }`}
    >
      {/* The image area is the drag handle */}
      <div
        {...attributes}
        {...listeners}
        aria-label={`${capitalize(noun)} ${n}: ${item.name}. Press space to pick up and use arrow keys to move.`}
        className="relative aspect-[3/4] cursor-grab touch-manipulation bg-surface-container active:cursor-grabbing"
      >
        {children}
        <span className="absolute top-xs left-xs rounded-sm bg-primary px-sm text-label-md text-on-primary">{n}</span>
      </div>
      <div className="flex items-center justify-between gap-xs px-xs py-xs">
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move ${noun} ${n} earlier`} className={smallButton}>
          <Icon name="chevronLeft" />
        </button>
        <span className="min-w-0 flex-1 truncate text-center text-label-md text-on-surface-variant" title={item.name}>
          {item.name}
        </span>
        <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label={`Move ${noun} ${n} later`} className={smallButton}>
          <Icon name="chevronRight" />
        </button>
        <button type="button" onClick={onRemove} aria-label={`Remove ${noun} ${n}`} className={`${smallButton} hover:text-error`}>
          <Icon name="close" size={18} />
        </button>
      </div>
    </li>
  );
}

function capitalize(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
