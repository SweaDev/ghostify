import type { ItemState } from './db';
import { art, BUTTON, type Glyph, normalizeGlyph } from './glyph';
import type { Settings } from './settings';

/** Inbox: the first Later items. It is a popup tab, but no list of its own. */
export const INBOX = 'inbox';
const INBOX_LABEL = 'Inbox';
/** Longest tab name. */
export const MAX_TAB_LABEL = 24;
/** Most tabs of the user's own. */
export const MAX_TABS = 24;
const CUSTOM_ID = /^tab-[a-z0-9-]{1,36}$/;
const isCustom = (id: unknown): id is `tab-${string}` =>
  typeof id === 'string' && CUSTOM_ID.test(id);

/** A list items are kept in (an item's `state`). */
export interface TabDef {
  id: ItemState;
  label: string;
  builtin?: true;
  /** What its tab shows beside the name. */
  glyph: Glyph;
}

export interface TabSettings {
  /** Every list, in the order the Ghostify page shows those the popup doesn't. */
  list: TabDef[];
  /** The popup's tabs in order, Inbox too; tabs not in it are off in the popup. */
  popup: string[];
  /** Inbox's glyph (Inbox is not in `list`). */
  inboxGlyph: Glyph;
}

export const BUILTIN_TABS: TabDef[] = [
  { id: 'bookmark', label: 'Bookmarked', builtin: true, glyph: art('bookmark') },
  { id: 'ghost', label: 'Ghostified', builtin: true, glyph: BUTTON },
  { id: 'later', label: 'Later', builtin: true, glyph: art('later') },
  { id: 'snoozed', label: 'Snoozed', builtin: true, glyph: art('snooze') },
  { id: 'viewed', label: 'Viewed', builtin: true, glyph: art('eye') },
];

export const DEFAULT_TABS: TabSettings = {
  list: BUILTIN_TABS,
  popup: [INBOX, 'bookmark', 'ghost', 'later', 'snoozed'],
  inboxGlyph: art('inbox'),
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

function normalizeTab(v: unknown): TabDef | undefined {
  if (!isObj(v)) return undefined;
  const builtin = BUILTIN_TABS.find((b) => b.id === v.id);
  if (!builtin && !isCustom(v.id)) return undefined;
  // Kept as typed (a trailing space may be the next word); a blank one gets a name.
  const label = typeof v.label === 'string' ? v.label.slice(0, MAX_TAB_LABEL) : '';
  // Before 5.6 tabs had no glyph: built-ins get theirs, others the ghost button's.
  const glyph = normalizeGlyph(v.glyph, builtin?.glyph ?? BUTTON, true);
  if (builtin) return { ...builtin, label: label.trim() ? label : builtin.label, glyph };
  return { id: v.id as TabDef['id'], label: label.trim() ? label : 'Tab', glyph };
}

/**
 * Stored tab settings made safe to use: unknown and repeated tabs are dropped, missing built-ins
 * come back, names and the number of tabs of the user's own are bounded, and the popup only names
 * known tabs (Inbox included).
 */
export function normalizeTabs(v: unknown): TabSettings {
  const s = isObj(v) ? v : {};
  const seen = new Set<string>();
  let custom = 0;
  const list = (Array.isArray(s.list) ? s.list : [])
    .map(normalizeTab)
    .filter((t): t is TabDef => !!t && !seen.has(t.id) && !!seen.add(t.id))
    .filter((t) => t.builtin || ++custom <= MAX_TABS);
  for (const b of BUILTIN_TABS) if (!seen.has(b.id)) list.push(b);
  const ids = new Set<string>([INBOX, ...list.map((t) => t.id)]);
  const popup = Array.isArray(s.popup)
    ? [...new Set(s.popup.filter((id): id is string => typeof id === 'string' && ids.has(id)))]
    : DEFAULT_TABS.popup;
  const inboxGlyph = normalizeGlyph(s.inboxGlyph, DEFAULT_TABS.inboxGlyph, true);
  return { list, popup, inboxGlyph };
}

/** A tab's name: its own, else the built-in one, else its id. */
export function tabLabel(t: TabSettings, id: string): string {
  if (id === INBOX) return INBOX_LABEL;
  return (
    t.list.find((x) => x.id === id)?.label ?? BUILTIN_TABS.find((x) => x.id === id)?.label ?? id
  );
}

/** A tab's glyph: its own, else the built-in one, else the ghost button's. */
export function tabGlyph(t: TabSettings, id: string): Glyph {
  if (id === INBOX) return t.inboxGlyph;
  return (
    t.list.find((x) => x.id === id)?.glyph ?? BUILTIN_TABS.find((x) => x.id === id)?.glyph ?? BUTTON
  );
}

/** Every tab in the Ghostify page's order: the popup's, then the rest (Inbox first of those). */
export const pageTabs = (t: TabSettings): string[] => [
  ...t.popup,
  ...[INBOX, ...t.list.map((x) => x.id)].filter((id) => !t.popup.includes(id)),
];

/** Adds a tab of the user's own, at the end of the list and of the popup; returns it too. */
export function newTab(t: TabSettings, label = 'New tab'): { tabs: TabSettings; id: ItemState } {
  const id = `tab-${crypto.randomUUID().slice(0, 8)}` as const;
  const tab: TabDef = { id, label: label.slice(0, MAX_TAB_LABEL), glyph: BUTTON };
  return { tabs: { ...t, list: [...t.list, tab], popup: [...t.popup, id] }, id };
}

/** Tabs `add-to-tab` steps and deleted tabs' items can go to (not Snoozed, which needs a time). */
export const targetTabs = (t: TabSettings): TabDef[] => t.list.filter((x) => x.id !== 'snoozed');

/**
 * Settings without a tab of the user's own: out of the list and the popup, and `add-to-tab`
 * steps that filled it fill `to` instead. Built-in tabs can't be deleted. The items are moved
 * apart from this (`moveState`).
 */
export function deleteTab(s: Settings, id: string, to: ItemState): Settings {
  if (!isCustom(id) || id === to || to === 'snoozed') return s;
  return {
    ...s,
    tabs: {
      ...s.tabs,
      list: s.tabs.list.filter((x) => x.id !== id),
      popup: s.tabs.popup.filter((x) => x !== id),
    },
    actions: {
      ...s.actions,
      list: s.actions.list.map((a) =>
        a.steps.some((st) => st.atomic === 'add-to-tab' && st.params?.tab === id)
          ? {
              ...a,
              steps: a.steps.map((st) =>
                st.atomic === 'add-to-tab' && st.params?.tab === id
                  ? { ...st, params: { ...st.params, tab: to } }
                  : st,
              ),
            }
          : a,
      ),
    },
  };
}
