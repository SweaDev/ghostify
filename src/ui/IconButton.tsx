import type { ReactNode } from 'react';

/** A small button that is only an icon, named by its label (also shown on hover). */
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
