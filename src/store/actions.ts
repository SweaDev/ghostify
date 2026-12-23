import type { Params } from '../actions/define';
import { isRecord } from '../util';
import { num } from './button-style';
import { ofFeeds, resolveScoped } from './feed-key';
import { art, BUTTON, type Glyph, normalizeGlyph } from './glyph';

/** One atomic action in a top-level action; `wait: false` starts it without waiting for it. */
export interface ActionStep {
  atomic: string;
  params?: Params;
  wait: boolean;
}

/** What a ghost button (or a Ghostify page button) does: atomic actions in order. */
export interface TopAction {
  id: string;
  label: string;
  enabled: boolean;
  builtin?: true;
  /** What its tray button, pin and menu entries show. */
  glyph: Glyph;
  steps: ActionStep[];
}

export interface ActionSettings {
  /** Every top-level action; `ghostify` is the ghost button's own. */
  list: TopAction[];
  /** Action ids the popup's page card offers, in order. */
  page: string[];
  /** Action ids the long-press tray offers, in order. */
  tray: string[];
  /** Per-site trays (by site id) that replace `tray` on that site. */
  siteTrays: Record<string, string[]>;
  /** Per-feed trays (by `feedKey`) that replace the site's on that feed. */
  feedTrays: Record<string, string[]>;
  /** How long a press opens the tray, in ms. */
  longPressMs: number;
}

export const GHOSTIFY = 'ghostify';
export const QUEUE = 'queue';
export const MAX_TRAY = 8;
export const MAX_LABEL = 24;
export const ACTION_LIMITS = {
  longPressMs: [250, 1500],
} as const;

const step = (atomic: string, params?: Params, wait = true): ActionStep => ({
  atomic,
  wait,
  ...(params && { params }),
});
const ai = [step('ai-summarize', undefined, false), step('ai-index', undefined, false)];

export const BUILTIN_ACTIONS: TopAction[] = [
  {
    id: QUEUE,
    label: 'Queue',
    enabled: true,
    builtin: true,
    glyph: art('queue'),
    steps: [step('hide'), step('add-to-tab', { tab: 'queued' }), ...ai],
  },
  {
    id: GHOSTIFY,
    label: 'Ghostify',
    enabled: true,
    builtin: true,
    glyph: BUTTON,
    steps: [step('hide'), step('add-to-tab', { tab: 'ghost' })],
  },
  {
    id: 'bookmark-hide',
    label: 'Bookmark',
    enabled: true,
    builtin: true,
    glyph: art('bookmark'),
    steps: [step('hide'), step('add-to-tab', { tab: 'bookmark' }), ...ai],
  },
  {
    id: 'bookmark-only',
    label: 'Bookmark only',
    enabled: true,
    builtin: true,
    glyph: art('bookmark-eye'),
    steps: [step('add-to-tab', { tab: 'bookmark' }), ...ai],
  },
  {
    id: 'later',
    label: 'Later',
    enabled: true,
    builtin: true,
    glyph: art('later'),
    steps: [step('hide'), step('add-to-tab', { tab: 'later' }), ...ai],
  },
  {
    id: 'view',
    label: 'View',
    enabled: true,
    builtin: true,
    glyph: art('eye'),
    steps: [
      step('hide'),
      step('add-to-tab', { tab: 'viewed' }),
      step('open-tab', { active: 'yes' }),
      ...ai,
    ],
  },
  {
    id: 'snooze',
    label: 'Snooze',
    enabled: true,
    builtin: true,
    glyph: art('snooze'),
    steps: [step('hide'), step('snooze', { days: 3 })],
  },
];

/** The default order of the page card and the tray; Bookmark only and View are left out. */
export const DEFAULT_ORDER = [QUEUE, 'bookmark-hide', GHOSTIFY, 'later', 'snooze'];
/** The tray before 5.3; a stored one still equal to it gets the new default. */
const OLD_TRAY = ['bookmark-hide', 'bookmark-only', 'later', 'view', 'snooze'];
/** The default order before Queue (7.3): a page card or tray stored then, still in it, gets the new one. */
const OLD_ORDER = ['bookmark-hide', GHOSTIFY, 'later', 'snooze'];

export const DEFAULT_ACTIONS: ActionSettings = {
  list: BUILTIN_ACTIONS,
  page: DEFAULT_ORDER,
  tray: DEFAULT_ORDER,
  siteTrays: {},
  feedTrays: {},
  longPressMs: 500,
};

function normalizeSteps(v: unknown): ActionStep[] {
  if (!Array.isArray(v)) return [];
  return v.filter(isRecord).flatMap((s) => {
    if (typeof s.atomic !== 'string' || !s.atomic) return [];
    const params = isRecord(s.params)
      ? Object.fromEntries(
          Object.entries(s.params).filter(
            ([, p]) => typeof p === 'string' || (typeof p === 'number' && Number.isFinite(p)),
          ),
        )
      : undefined;
    return [step(s.atomic, params as Params | undefined, s.wait !== false)];
  });
}

function normalizeAction(v: unknown): TopAction | undefined {
  if (!isRecord(v) || typeof v.id !== 'string' || !v.id) return undefined;
  const builtin = BUILTIN_ACTIONS.find((b) => b.id === v.id);
  // Kept as typed (a trailing space may be the next word); a blank one gets a name.
  const label = typeof v.label === 'string' ? v.label.slice(0, MAX_LABEL) : '';
  return {
    id: v.id,
    label: label.trim() ? label : builtin?.label || 'Action',
    // The ghost button's own action is always on.
    enabled: v.id === GHOSTIFY || v.enabled !== false,
    ...(builtin && { builtin: true as const }),
    // Before 5.6 actions had no glyph: built-ins get theirs, others the ghost button's.
    glyph: normalizeGlyph(v.glyph, builtin?.glyph ?? BUTTON, true),
    steps: Array.isArray(v.steps) ? normalizeSteps(v.steps) : (builtin?.steps ?? []),
  };
}

/** Known action ids, once each, at most `MAX_TRAY`. */
function normalizeIds(v: unknown, ids: Set<string>): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((id): id is string => typeof id === 'string' && ids.has(id)))].slice(
    0,
    MAX_TRAY,
  );
}

const sameIds = (a: unknown, b: string[]) =>
  Array.isArray(a) && a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Stored action settings made safe to use: malformed actions and steps are dropped, missing
 * built-ins come back, the page card and trays only name known actions, and numbers are clamped.
 * Settings from before the page card (no `page`) with the old default tray get the new one, and
 * settings from before Queue (no `queue` action) with the old default order get the new one.
 */
export function normalizeActions(v: unknown): ActionSettings {
  const s = isRecord(v) ? v : {};
  const d = DEFAULT_ACTIONS;
  const seen = new Set<string>();
  const list = (Array.isArray(s.list) ? s.list : [])
    .map(normalizeAction)
    .filter((a): a is TopAction => !!a && !seen.has(a.id) && !!seen.add(a.id));
  const preQueue = list.length > 0 && !seen.has(QUEUE);
  const oldOrder = (v: unknown) => preQueue && sameIds(v, OLD_ORDER);
  for (const b of BUILTIN_ACTIONS) if (!seen.has(b.id)) list.push(b);
  const ids = new Set(list.map((a) => a.id));
  const L = ACTION_LIMITS;
  const trays = (v: unknown) =>
    Object.fromEntries(
      Object.entries(isRecord(v) ? v : {})
        .filter(([, t]) => Array.isArray(t))
        .map(([key, t]) => [key, normalizeIds(t, ids)]),
    );
  return {
    list,
    page: Array.isArray(s.page) && !oldOrder(s.page) ? normalizeIds(s.page, ids) : d.page,
    tray:
      Array.isArray(s.tray) && !(!('page' in s) && sameIds(s.tray, OLD_TRAY)) && !oldOrder(s.tray)
        ? normalizeIds(s.tray, ids)
        : d.tray,
    siteTrays: trays(s.siteTrays),
    feedTrays: trays(s.feedTrays),
    longPressMs: Math.round(num(s.longPressMs, L.longPressMs, d.longPressMs)),
  };
}

export const actionById = (a: ActionSettings, id: string) => a.list.find((x) => x.id === id);

const enabled = (a: ActionSettings, ids: string[]) =>
  ids.map((id) => actionById(a, id)).filter((x): x is TopAction => !!x?.enabled);

/** The tray on a feed (or a site, or everywhere); enabled actions only. */
export const trayFor = (a: ActionSettings, siteId?: string, feedName?: string): TopAction[] =>
  enabled(
    a,
    resolveScoped({ all: a.tray, sites: a.siteTrays, feeds: a.feedTrays }, siteId, feedName),
  );

/** Whether a tray of the site or of one of its feeds has the action, turned on. */
export const offeredOn = (a: ActionSettings, siteId: string, actionId: string) =>
  [undefined, ...Object.keys(ofFeeds(a.feedTrays, siteId))].some((feed) =>
    trayFor(a, siteId, feed).some((x) => x.id === actionId),
  );

/** The popup page card's actions, in order; enabled actions only. */
export const pageFor = (a: ActionSettings): TopAction[] => enabled(a, a.page);

/**
 * Whether an action hides the item, as feeds guess it before the background answers (the `hide`
 * step); the background's result decides.
 */
export const hidesItem = (a: TopAction) => a.steps.some((s) => s.atomic === 'hide');

/** A built-in action as Ghostify ships it. */
export const builtinAction = (id: string) => BUILTIN_ACTIONS.find((b) => b.id === id);
