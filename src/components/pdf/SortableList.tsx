// A grid of thumbnails that can be reordered by drag and drop (mouse, touch
// and keyboard), using dnd-kit. The parent owns the order; we only report moves.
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
import { Icon } from '../ui/Icon';

export interface ImageItem {
  id: string;
  name: string;
  /** Object URL for the preview <img> */
  url: string;
}

interface SortableListProps {
  items: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  onRemove: (id: string) => void;
}

export function SortableList({ items, onChange, onRemove }: SortableListProps) {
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
              onMove={(by) => move(index, by)}
              onRemove={() => onRemove(item.id)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

interface ThumbProps {
  item: ImageItem;
  index: number;
  total: number;
  onMove: (by: number) => void;
  onRemove: () => void;
}

const smallButton =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-sm text-on-surface-variant hover:bg-surface-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-30';

function SortableThumb({ item, index, total, onMove, onRemove }: ThumbProps) {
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
        aria-label={`Page ${n}: ${item.name}. Press space to pick up and use arrow keys to move.`}
        className="relative aspect-[3/4] cursor-grab touch-manipulation bg-surface-container active:cursor-grabbing"
      >
        <img src={item.url} alt="" className="absolute inset-0 size-full object-contain" draggable={false} />
        <span className="absolute top-xs left-xs rounded-sm bg-primary px-sm text-label-md text-on-primary">{n}</span>
      </div>
      <div className="flex items-center justify-between gap-xs px-xs py-xs">
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move page ${n} earlier`} className={smallButton}>
          <Icon name="chevronLeft" />
        </button>
        <span className="min-w-0 flex-1 truncate text-center text-label-md text-on-surface-variant" title={item.name}>
          {item.name}
        </span>
        <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label={`Move page ${n} later`} className={smallButton}>
          <Icon name="chevronRight" />
        </button>
        <button type="button" onClick={onRemove} aria-label={`Remove page ${n}`} className={`${smallButton} hover:text-error`}>
          <Icon name="close" size={18} />
        </button>
      </div>
    </li>
  );
}
