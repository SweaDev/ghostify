import type { Params } from '../actions/define';
import { color, num } from './button-style';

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
  steps: ActionStep[];
}

/** The label above each tray button. */
export interface LabelStyle {
  show: boolean;
  color: string;
  background: string;
  size: number;
  weight: number;
  radius: number;
}

export interface ActionSettings {
  /** Every top-level action; `ghostify` is the ghost button's own. */
  list: TopAction[];
  /** Action ids the long-press tray offers, in order. */
  tray: string[];
  /** Per-site trays (by site id) that replace `tray` on that site. */
  siteTrays: Record<string, string[]>;
  label: LabelStyle;
  /** How many Later items show in Inbox. */
  inboxSize: number;
  /** How long a press opens the tray, in ms. */
  longPressMs: number;
}

export const GHOSTIFY = 'ghostify';
export const MAX_TRAY = 8;
export const MAX_LABEL = 24;
export const ACTION_LIMITS = {
  size: [9, 16],
  weight: [400, 800],
  radius: [0, 12],
  inboxSize: [1, 50],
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
    id: GHOSTIFY,
    label: 'Ghostify',
    enabled: true,
    builtin: true,
    steps: [step('hide'), step('add-to-tab', { tab: 'ghost' })],
  },
  {
    id: 'bookmark-hide',
    label: 'Bookmark',
    enabled: true,
    builtin: true,
    steps: [step('hide'), step('add-to-tab', { tab: 'bookmark' }), ...ai],
  },
  {
    id: 'bookmark-only',
    label: 'Bookmark only',
    enabled: true,
    builtin: true,
    steps: [step('add-to-tab', { tab: 'bookmark' }), ...ai],
  },
  {
    id: 'later',
    label: 'Later',
    enabled: true,
    builtin: true,
    steps: [step('hide'), step('add-to-tab', { tab: 'later' }), ...ai],
  },
  {
    id: 'snooze',
    label: 'Snooze',
    enabled: true,
    builtin: true,
    steps: [step('hide'), step('snooze', { days: 3 })],
  },
];

export const DEFAULT_ACTIONS: ActionSettings = {
  list: BUILTIN_ACTIONS,
  tray: ['bookmark-hide', 'bookmark-only', 'later', 'snooze'],
  siteTrays: {},
  label: {
    show: true,
    color: '#ffffff',
    background: '#1e1b4bdd',
    size: 11,
    weight: 600,
    radius: 6,
  },
  inboxSize: 5,
  longPressMs: 500,
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

function normalizeSteps(v: unknown): ActionStep[] {
  if (!Array.isArray(v)) return [];
  return v.filter(isObj).flatMap((s) => {
    if (typeof s.atomic !== 'string' || !s.atomic) return [];
    const params = isObj(s.params)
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
  if (!isObj(v) || typeof v.id !== 'string' || !v.id) return undefined;
  const builtin = BUILTIN_ACTIONS.find((b) => b.id === v.id);
  // Kept as typed (a trailing space may be the next word); a blank one gets a name.
  const label = typeof v.label === 'string' ? v.label.slice(0, MAX_LABEL) : '';
  return {
    id: v.id,
    label: label.trim() ? label : builtin?.label || 'Action',
    // The ghost button's own action is always on.
    enabled: v.id === GHOSTIFY || v.enabled !== false,
    ...(builtin && { builtin: true as const }),
    steps: Array.isArray(v.steps) ? normalizeSteps(v.steps) : (builtin?.steps ?? []),
  };
}

function normalizeTray(v: unknown, ids: Set<string>): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((id): id is string => typeof id === 'string' && ids.has(id)))]
    .filter((id) => id !== GHOSTIFY)
    .slice(0, MAX_TRAY);
}

/**
 * Stored action settings made safe to use: malformed actions and steps are dropped, missing
 * built-ins come back, trays only name known actions, and numbers and colors are clamped.
 */
export function normalizeActions(v: unknown): ActionSettings {
  const s = isObj(v) ? v : {};
  const d = DEFAULT_ACTIONS;
  const seen = new Set<string>();
  const list = (Array.isArray(s.list) ? s.list : [])
    .map(normalizeAction)
    .filter((a): a is TopAction => !!a && !seen.has(a.id) && !!seen.add(a.id));
  for (const b of BUILTIN_ACTIONS) if (!seen.has(b.id)) list.push(b);
  const ids = new Set(list.map((a) => a.id));
  const l = isObj(s.label) ? s.label : {};
  const L = ACTION_LIMITS;
  return {
    list,
    tray: Array.isArray(s.tray) ? normalizeTray(s.tray, ids) : d.tray,
    siteTrays: Object.fromEntries(
      Object.entries(isObj(s.siteTrays) ? s.siteTrays : {})
        .filter(([, t]) => Array.isArray(t))
        .map(([site, t]) => [site, normalizeTray(t, ids)]),
    ),
    label: {
      show: l.show !== false,
      color: color(l.color, d.label.color),
      background: color(l.background, d.label.background),
      size: num(l.size, L.size, d.label.size),
      weight: Math.round(num(l.weight, L.weight, d.label.weight) / 100) * 100,
      radius: num(l.radius, L.radius, d.label.radius),
    },
    inboxSize: Math.round(num(s.inboxSize, L.inboxSize, d.inboxSize)),
    longPressMs: Math.round(num(s.longPressMs, L.longPressMs, d.longPressMs)),
  };
}

export const actionById = (a: ActionSettings, id: string) => a.list.find((x) => x.id === id);

/** The tray on a site: its own, else the global one; enabled actions only. */
export function trayFor(a: ActionSettings, siteId?: string): TopAction[] {
  const ids = (siteId && a.siteTrays[siteId]) || a.tray;
  return ids.map((id) => actionById(a, id)).filter((x): x is TopAction => !!x?.enabled);
}

/**
 * Whether an action hides the item, as feeds guess it before the background answers (the `hide`
 * step); the background's result decides.
 */
export const hidesItem = (a: TopAction) => a.steps.some((s) => s.atomic === 'hide');

/** A built-in action as Ghostify ships it. */
export const builtinAction = (id: string) => BUILTIN_ACTIONS.find((b) => b.id === id);
