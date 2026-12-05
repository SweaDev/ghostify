import { Eye, X } from 'lucide-react';
import type { TopAction } from '../store/actions';
import { ActionIcon } from './ActionMenu';

/** Runs an action, or Unghostify, on every selected item. */
export function BulkBar(props: {
  count: number;
  shown: number;
  actions: TopAction[];
  onAll(): void;
  onClear(): void;
  onRun(action: TopAction): void;
  onUnghost(): void;
}) {
  if (!props.count) return null;
  const btn =
    'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-ghost-50 hover:text-ghost-700 dark:text-zinc-200 dark:hover:bg-ghost-900/40';
  return (
    <div
      role="toolbar"
      aria-label="Selected items"
      className="sticky top-16 z-10 mb-3 flex flex-wrap items-center gap-1 rounded-xl border border-ghost-200 bg-white/95 px-2 py-1.5 shadow-sm backdrop-blur dark:border-ghost-900 dark:bg-zinc-900/95"
    >
      <span className="px-1 font-medium text-sm">{props.count} selected</span>
      {props.count < props.shown && (
        <button type="button" className={btn} onClick={props.onAll}>
          Select all {props.shown}
        </button>
      )}
      <span className="mx-1 h-4 w-px bg-zinc-200 dark:bg-zinc-700" />
      {props.actions
        .filter((a) => a.enabled)
        .map((a) => (
          <button key={a.id} type="button" className={btn} onClick={() => props.onRun(a)}>
            <ActionIcon action={a} className="size-3.5" />
            {a.label}
          </button>
        ))}
      <button type="button" className={btn} onClick={props.onUnghost}>
        <Eye className="size-3.5" />
        Unghostify
      </button>
      <button
        type="button"
        aria-label="Clear selection"
        className={`${btn} ml-auto`}
        onClick={props.onClear}
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
