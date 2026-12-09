import type { ReactNode } from 'react';
import type { GhostItem } from '../store/db';
import type { ItemCardProps } from './ItemCard';
import { ItemList } from './ItemList';
import { queueDays } from './queue-days';

/** Queued, grouped by the day each item was queued; Today always shows, saying when it is empty. */
export function QueueList(props: {
  items: GhostItem[] | undefined;
  now?: number;
  compact?: boolean;
  actions?(item: GhostItem): ReactNode;
  note?(item: GhostItem): ReactNode;
  onUnghost?: ItemCardProps['onUnghost'];
  onOpen?: ItemCardProps['onOpen'];
  onTag?: ItemCardProps['onTag'];
  activeTag?: string;
  selected?: Set<string>;
  onSelect?: ItemCardProps['onSelect'];
}) {
  const { items, now, compact, ...list } = props;
  if (!items) return null;
  return (
    <div className="flex flex-col gap-4">
      {queueDays(items, now).map((d) => (
        <section key={d.day} aria-label={d.label}>
          <h2
            className={`flex items-baseline gap-2 px-2 pb-1 font-semibold text-zinc-700 dark:text-zinc-200 ${compact ? 'text-xs' : 'text-sm'}`}
          >
            {d.label}
            {d.items.length > 0 && (
              <span className="font-normal text-zinc-500 tabular-nums">{d.items.length}</span>
            )}
          </h2>
          {d.items.length ? (
            <ItemList {...list} compact={compact} items={d.items} empty={{ title: '' }} />
          ) : (
            <p className={`px-2 text-zinc-500 ${compact ? 'text-xs' : 'text-sm'}`}>
              Nothing queued today.
              {!items.length && ' Long-press the ghost on a post and pick Queue.'}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
