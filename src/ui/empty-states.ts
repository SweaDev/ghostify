import type { ItemState } from '../store/db';

/** A list of items: a state, or Inbox (the first Later items). */
export type View = ItemState | 'inbox';

/** What an empty list says, on the Ghostify page and in the popup. */
export const EMPTY: Record<View, { title: string; hint: string }> = {
  inbox: {
    title: 'Inbox zero',
    hint: 'The first items of Later wait here. Deal with one and the next comes in.',
  },
  ghost: {
    title: 'No ghosts here',
    hint: 'Hover a post on a supported site and click the ghost to hide it.',
  },
  bookmark: {
    title: 'No bookmarks yet',
    hint: 'Long-press the ghost on a post and pick Bookmark.',
  },
  later: {
    title: 'Nothing saved for later',
    hint: 'Long-press the ghost on a post and pick Later.',
  },
  snoozed: {
    title: 'Nothing snoozed',
    hint: 'Snoozed posts show on the site again when time is up.',
  },
  viewed: {
    title: 'Nothing viewed yet',
    hint: 'Long-press the ghost on a post and pick View to open it and keep it here.',
  },
};

/** What an empty list says; a list of the user's own is named by its tab. */
export const emptyFor = (view: string, label: string): { title: string; hint: string } =>
  (EMPTY as Record<string, { title: string; hint: string }>)[view] ?? {
    title: `Nothing in ${label} yet`,
    hint: `Actions that add to ${label} keep posts here.`,
  };
