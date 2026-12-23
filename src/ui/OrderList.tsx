import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconButton } from './IconButton';
import { field } from './kit';

/** Moves `list[i]` by `by` places (clamped). */
export function shift<T>(list: T[], i: number, by: number): T[] {
  const j = Math.max(0, Math.min(list.length - 1, i + by));
  const next = [...list];
  const [x] = next.splice(i, 1);
  next.splice(j, 0, x as T);
  return next;
}

/** One entry of an ordered list: its id, name and an optional note ("turned off"). */
export interface OrderEntry {
  id: string;
  label: string;
  note?: string;
}

/**
 * Ids in an order the user sets: move up and down, remove, and add from the entries not in it.
 * Being in the list means active. With `split`, the entries from that place on are marked as
 * being in More.
 */
export function OrderList(props: {
  items: OrderEntry[];
  /** Entries that can be added, in the order the menu offers them. */
  addable: OrderEntry[];
  /** Where the list goes, for labels: "the tray", "the popup". */
  noun: string;
  max?: number;
  split?: number;
  empty?: ReactNode;
  onChange(ids: string[]): void;
}) {
  const { items, noun } = props;
  const ids = items.map((x) => x.id);
  const set = props.onChange;
  return (
    <div className="flex flex-col gap-2">
      {items.length === 0 && props.empty}
      <ol className="flex flex-col gap-1">
        {items.map((x, i) => (
          <li key={x.id} className="flex flex-col">
            {props.split !== undefined && i === props.split && (
              <span className="mt-1 mb-0.5 ml-7 border-zinc-200 border-t pt-1 text-xs text-zinc-500 dark:border-zinc-700">
                In More
              </span>
            )}
            <span className="flex items-center gap-2 text-sm">
              <span className="w-5 text-right text-zinc-400">{i + 1}.</span>
              <span className="flex-1">
                {x.label}
                {x.note && <span className="text-zinc-500"> ({x.note})</span>}
              </span>
              <IconButton label={`Move ${x.label} up`} onClick={() => set(shift(ids, i, -1))}>
                <ArrowUp className="size-4" />
              </IconButton>
              <IconButton label={`Move ${x.label} down`} onClick={() => set(shift(ids, i, 1))}>
                <ArrowDown className="size-4" />
              </IconButton>
              <IconButton
                label={`Remove ${x.label} from ${noun}`}
                onClick={() => set(ids.filter((id) => id !== x.id))}
              >
                <Trash2 className="size-4" />
              </IconButton>
            </span>
          </li>
        ))}
      </ol>
      {(props.max === undefined || items.length < props.max) && props.addable.length > 0 && (
        <select
          aria-label={`Add to ${noun}`}
          value=""
          onChange={(e) => e.target.value && set([...ids, e.target.value])}
          className={`${field} self-start`}
        >
          <option value="">Add to {noun}…</option>
          {props.addable.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
