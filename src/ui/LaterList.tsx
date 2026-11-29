import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDownToLine, ArrowUpToLine, GripVertical } from 'lucide-react';
import type { ReactNode } from 'react';
import type { GhostItem } from '../store/db';
import { moveLater } from '../store/items';
import { EmptyState } from './EmptyState';
import { IconButton, ItemCard, type ItemCardProps } from './ItemCard';

interface RowProps extends Omit<ItemCardProps, 'item' | 'actions' | 'note' | 'selected'> {
  selected?: Set<string>;
  item: GhostItem;
  index: number;
  last: number;
  actions?(item: GhostItem): ReactNode;
  note?(item: GhostItem): ReactNode;
}

function Row({ item, index, last, actions, note, selected, ...card }: RowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.key });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-start gap-1 ${isDragging ? 'relative z-10 opacity-80' : ''}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Move ${item.title}`}
        title="Drag to reorder (or focus and use the arrow keys)"
        className="mt-3 cursor-grab touch-none rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 focus-visible:outline-2 focus-visible:outline-ghost-500 active:cursor-grabbing dark:hover:bg-zinc-800"
      >
        <GripVertical className="size-4" />
      </button>
      <div className="min-w-0 flex-1">
        <ItemCard
          item={item}
          {...card}
          selected={selected?.has(item.key)}
          note={note?.(item)}
          actions={
            <>
              {index > 0 && (
                <IconButton label="Move to top" onClick={() => void moveLater(item.key, 0)}>
                  <ArrowUpToLine className="size-4" />
                </IconButton>
              )}
              {index < last && (
                <IconButton label="Move to bottom" onClick={() => void moveLater(item.key, last)}>
                  <ArrowDownToLine className="size-4" />
                </IconButton>
              )}
              {actions?.(item)}
            </>
          }
        />
      </div>
    </li>
  );
}

/** Later in its own order: drag a row (or use its handle with the keyboard) to move it. */
export function LaterList(props: {
  items: GhostItem[] | undefined;
  empty: { title: string; hint?: ReactNode };
  actions?(item: GhostItem): ReactNode;
  note?(item: GhostItem): ReactNode;
  onUnghost?: ItemCardProps['onUnghost'];
  onOpen?: ItemCardProps['onOpen'];
  onTag?: ItemCardProps['onTag'];
  activeTag?: string;
  selected?: Set<string>;
  onSelect?: ItemCardProps['onSelect'];
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const { items, empty, ...rest } = props;
  if (!items) return null;
  if (!items.length) return <EmptyState title={empty.title}>{empty.hint}</EmptyState>;
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const to = items.findIndex((i) => i.key === over.id);
    if (to >= 0) void moveLater(String(active.id), to);
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.key)} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-1">
          {items.map((item, index) => (
            <Row key={item.key} item={item} index={index} last={items.length - 1} {...rest} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
