import { isRecord } from '../util';
import type { TopAction } from './actions';
import { BUTTON } from './glyph';
import { DEFAULT_SETTINGS, type Settings, withDefaults } from './settings';
import type { TabDef } from './tabs';

/**
 * The visible part of settings: looks, what shows where and in what order, names and glyphs.
 * Sites, AI settings, what actions do and which actions and tabs exist are not preferences.
 * A new visible setting goes here too (see AGENTS.md).
 */
export interface Preferences {
  ui: Settings['ui'];
  page: Settings['page'];
  actions: Pick<
    Settings['actions'],
    'page' | 'tray' | 'siteTrays' | 'feedTrays' | 'longPressMs'
  > & {
    list: Pick<TopAction, 'id' | 'label' | 'enabled' | 'glyph'>[];
  };
  tabs: Pick<Settings['tabs'], 'popup'> & {
    list: Pick<TabDef, 'id' | 'label' | 'glyph'>[];
  };
}

/** Storage keys that are preferences (a subset of `SETTINGS_KEYS`). */
export const PREFERENCE_KEYS = [
  'local:grabDock',
  'local:grabAdvanced',
  'local:showHidden',
] as const;

const ACTION_FIELDS = ['page', 'tray', 'siteTrays', 'feedTrays', 'longPressMs'] as const;
const TAB_FIELDS = ['popup'] as const;

type Obj = Record<string, unknown>;
const only = (o: Obj, keys: readonly string[]) =>
  Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));

export function pickPreferences(s: Settings): Preferences {
  const a = s.actions;
  const t = s.tabs;
  return {
    ui: s.ui,
    page: s.page,
    actions: {
      page: a.page,
      tray: a.tray,
      siteTrays: a.siteTrays,
      feedTrays: a.feedTrays,
      longPressMs: a.longPressMs,
      list: a.list.map(({ id, label, enabled, glyph }) => ({ id, label, enabled, glyph })),
    },
    tabs: {
      popup: t.popup,
      list: t.list.map(({ id, label, glyph }) => ({ id, label, glyph })),
    },
  };
}

/** `list` with `fields` taken from the rows of `raw` by id, in `raw`'s order; the rest after. */
function mergeById<T extends { id: string }>(list: T[], raw: unknown, fields: string[]): T[] {
  const rows = (Array.isArray(raw) ? raw : []).filter(isRecord);
  const order = new Map(rows.map((r, i) => [r.id, i]));
  const rank = (x: T, i: number) => order.get(x.id) ?? rows.length + i;
  return list
    .map((x, i) => {
      const r = rows.find((r) => r.id === x.id);
      return { x: r ? { ...x, ...only(r, fields) } : x, rank: rank(x, i) };
    })
    .sort((a, b) => a.rank - b.rank)
    .map((e) => e.x);
}

/**
 * Settings `s` with the preferences in `raw` (a backup's, unchecked). Actions and tabs are matched
 * by id: those `s` lacks are skipped and none are added or deleted. The settings normalizers drop
 * unknown ids and bad values.
 */
export function applyPreferences(s: Settings, raw: unknown): Settings {
  const p = isRecord(raw) ? raw : {};
  const a = isRecord(p.actions) ? p.actions : {};
  const t = isRecord(p.tabs) ? p.tabs : {};
  return withDefaults({
    ...s,
    ui: { ...s.ui, ...(isRecord(p.ui) ? p.ui : {}) },
    page: { ...s.page, ...(isRecord(p.page) ? p.page : {}) },
    actions: {
      ...s.actions,
      ...only(a, ACTION_FIELDS),
      list: mergeById(s.actions.list, a.list, ['label', 'enabled', 'glyph']),
    },
    tabs: {
      ...s.tabs,
      ...only(t, TAB_FIELDS),
      list: mergeById(s.tabs.list, t.list, ['label', 'glyph']),
    },
  } as Partial<Settings>);
}

/** Preferences as installed, for `s`: its own actions and tabs keep their names, after the built-ins. */
export function defaultPreferences(s: Settings): Preferences {
  const d = pickPreferences(DEFAULT_SETTINGS);
  const actions = new Set(d.actions.list.map((x) => x.id));
  const tabs = new Set(d.tabs.list.map((x) => x.id));
  return {
    ...d,
    actions: {
      ...d.actions,
      list: [
        ...d.actions.list,
        ...s.actions.list
          .filter((x) => !actions.has(x.id))
          .map(({ id, label }) => ({ id, label, enabled: true, glyph: BUTTON })),
      ],
    },
    tabs: {
      ...d.tabs,
      list: [
        ...d.tabs.list,
        ...s.tabs.list
          .filter((x) => !tabs.has(x.id))
          .map(({ id, label }) => ({ id, label, glyph: BUTTON })),
      ],
    },
  };
}
