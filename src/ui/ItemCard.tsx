import { Eye } from 'lucide-react';
import type { ReactNode } from 'react';
import type { GhostItem } from '../store/db';
import { duration, timeAgo } from './format';
import { GhostIcon } from './GhostIcon';
import { KIND_INFO } from './kinds';
import { Tags } from './Tags';
import { useThumb } from './useThumb';

export interface ItemCardProps {
  item: GhostItem;
  compact?: boolean;
  /** Extra action buttons, rendered before "Unghostify". */
  actions?: ReactNode;
  /** Extra line under the meta line (e.g. snooze time). */
  note?: ReactNode;
  onUnghost?(item: GhostItem): void;
  /** Opens the detail view when the thumbnail or excerpt is clicked. */
  onOpen?(item: GhostItem): void;
  onTag?(tag: string): void;
  activeTag?: string;
  /** Bulk selection: a checkbox shows when `onSelect` is given. */
  selected?: boolean;
  onSelect?(item: GhostItem, on: boolean): void;
}

export function IconButton(props: { label: string; onClick(): void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      onClick={props.onClick}
      className="rounded-lg p-1.5 text-zinc-400 transition group-hover:text-zinc-500 hover:bg-ghost-50 hover:text-ghost-600 focus-visible:outline-2 focus-visible:outline-ghost-500 dark:text-zinc-400 dark:hover:bg-ghost-900/40 dark:hover:text-ghost-300"
    >
      {props.children}
    </button>
  );
}

/** Kind badge (not for posts) and duration chip, over the card's thumbnail. */
function KindBadge({ item }: { item: GhostItem }) {
  const kind = item.kind && item.kind !== 'post' ? KIND_INFO[item.kind] : undefined;
  const secs = item.media?.duration;
  if (!kind && !secs) return null;
  return (
    <span className="pointer-events-none absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded-md bg-zinc-900/75 px-1 py-0.5 font-medium text-[10px] text-white leading-none backdrop-blur-sm">
      {kind && <kind.Icon className="size-3" aria-label={kind.label} />}
      {secs ? <span>{duration(secs)}</span> : null}
    </span>
  );
}

export function ItemCard(props: ItemCardProps) {
  const { item, compact, actions, note, onUnghost, onOpen } = props;
  const image = useThumb(item);
  const thumb = compact ? 'size-12' : 'size-16 sm:h-[72px] sm:w-28';
  const titleClass =
    'line-clamp-2 text-left font-medium text-sm leading-snug hover:text-ghost-600 dark:hover:text-ghost-300';
  return (
    <article
      className={`group flex gap-3 rounded-xl transition ${
        compact
          ? 'flex-wrap gap-y-1 p-2 hover:bg-zinc-50 dark:hover:bg-zinc-900'
          : 'flex-wrap border border-transparent p-2.5 hover:border-zinc-200 sm:flex-nowrap hover:bg-white hover:shadow-sm dark:hover:border-zinc-800 dark:hover:bg-zinc-900/60'
      }`}
    >
      {props.onSelect && (
        <input
          type="checkbox"
          aria-label={`Select ${item.title}`}
          checked={!!props.selected}
          onChange={(e) => props.onSelect?.(item, e.target.checked)}
          className="mt-1 size-4 shrink-0 accent-ghost-500"
        />
      )}
      <button
        type="button"
        aria-label="Show details"
        disabled={!onOpen}
        onClick={() => onOpen?.(item)}
        className={`${thumb} relative shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-ghost-100 to-ghost-200 enabled:cursor-zoom-in dark:from-ghost-900 dark:to-zinc-800`}
      >
        {image ? (
          <img src={image} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <GhostIcon className="size-full p-2.5 drop-shadow-sm transition group-hover:-rotate-6 group-hover:scale-110" />
        )}
        <KindBadge item={item} />
      </button>
      <div className="min-w-0 flex-1 basis-0">
        {onOpen ? (
          <button type="button" onClick={() => onOpen(item)} className={titleClass}>
            {item.title}
          </button>
        ) : item.url ? (
          <a href={item.url} target="_blank" rel="noreferrer" className={titleClass}>
            {item.title}
          </a>
        ) : (
          <span className="line-clamp-2 font-medium text-sm leading-snug">{item.title}</span>
        )}
        <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
          {[item.host, item.author, timeAgo(item.createdAt)].filter(Boolean).join(' · ')}
        </p>
        {note && <p className="mt-0.5 text-ghost-600 text-xs dark:text-ghost-300">{note}</p>}
        {!compact && (item.summary || item.excerpt) && (
          <button
            type="button"
            onClick={() => onOpen?.(item)}
            className="mt-1 line-clamp-2 text-left text-xs text-zinc-600 dark:text-zinc-300"
          >
            {item.summary || item.excerpt}
          </button>
        )}
        {!compact && <Tags tags={item.tags} active={props.activeTag} onTag={props.onTag} />}
      </div>
      <div
        // Compact (popup) cards show their actions on hover or focus, in a row of their own under
        // the text, so titles keep their width.
        className={`shrink-0 items-start gap-0.5 ${compact ? 'hidden w-full flex-wrap justify-end group-focus-within:flex group-hover:flex' : 'flex max-sm:w-full max-sm:justify-end sm:opacity-60 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100'}`}
      >
        {actions}
        {onUnghost && (
          <IconButton label="Unghostify (show on the site again)" onClick={() => onUnghost(item)}>
            <Eye className="size-4" />
          </IconButton>
        )}
      </div>
    </article>
  );
}
