import type { ItemState } from './db';

/** Inbox: the first Later items. It is a popup tab, but no list of its own. */
export const INBOX = 'inbox';
const INBOX_LABEL = 'Inbox';
/** Longest tab name. */
export const MAX_TAB_LABEL = 24;

/** A list items are kept in (an item's `state`). */
export interface TabDef {
  id: ItemState;
  label: string;
  builtin?: true;
}

export interface TabSettings {
  /** Every list, in the order the Ghostify page shows those the popup doesn't. */
  list: TabDef[];
  /** The popup's tabs in order, Inbox too; tabs not in it are off in the popup. */
  popup: string[];
}

export const BUILTIN_TABS: TabDef[] = [
  { id: 'bookmark', label: 'Bookmarked', builtin: true },
  { id: 'ghost', label: 'Ghostified', builtin: true },
  { id: 'later', label: 'Later', builtin: true },
  { id: 'snoozed', label: 'Snoozed', builtin: true },
  { id: 'viewed', label: 'Viewed', builtin: true },
];

export const DEFAULT_TABS: TabSettings = {
  list: BUILTIN_TABS,
  popup: [INBOX, 'bookmark', 'ghost', 'later', 'snoozed'],
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

function normalizeTab(v: unknown): TabDef | undefined {
  if (!isObj(v)) return undefined;
  const builtin = BUILTIN_TABS.find((b) => b.id === v.id);
  if (!builtin) return undefined;
  // Kept as typed (a trailing space may be the next word); a blank one gets its own name back.
  const label = typeof v.label === 'string' ? v.label.slice(0, MAX_TAB_LABEL) : '';
  return { ...builtin, label: label.trim() ? label : builtin.label };
}

/**
 * Stored tab settings made safe to use: unknown and repeated tabs are dropped, missing built-ins
 * come back, names are bounded, and the popup only names known tabs (Inbox included).
 */
export function normalizeTabs(v: unknown): TabSettings {
  const s = isObj(v) ? v : {};
  const seen = new Set<string>();
  const list = (Array.isArray(s.list) ? s.list : [])
    .map(normalizeTab)
    .filter((t): t is TabDef => !!t && !seen.has(t.id) && !!seen.add(t.id));
  for (const b of BUILTIN_TABS) if (!seen.has(b.id)) list.push(b);
  const ids = new Set<string>([INBOX, ...list.map((t) => t.id)]);
  const popup = Array.isArray(s.popup)
    ? [...new Set(s.popup.filter((id): id is string => typeof id === 'string' && ids.has(id)))]
    : DEFAULT_TABS.popup;
  return { list, popup };
}

/** A tab's name: its own, else the built-in one, else its id. */
export function tabLabel(t: TabSettings, id: string): string {
  if (id === INBOX) return INBOX_LABEL;
  return (
    t.list.find((x) => x.id === id)?.label ?? BUILTIN_TABS.find((x) => x.id === id)?.label ?? id
  );
}

/** Every tab in the Ghostify page's order: the popup's, then the rest (Inbox first of those). */
export const pageTabs = (t: TabSettings): string[] => [
  ...t.popup,
  ...[INBOX, ...t.list.map((x) => x.id)].filter((id) => !t.popup.includes(id)),
];
