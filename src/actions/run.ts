import { actionById } from '../store/actions';
import type { GhostDraft, GhostItem } from '../store/db';
import {
  getItem,
  ghostify,
  patchItem,
  restore,
  type Snapshot,
  snapshot,
  unghost,
} from '../store/items';
import { itemKey } from '../store/keys';
import type { Settings } from '../store/settings';
import type { ActionCtx, ActionServices, AtomicAction } from './define';
import { atomicAction, paramsFor } from './registry';

/** What running a top-level action did to the item. */
export interface ActionResult {
  key: string;
  /** The item now, or null when the action removed it (toggled off). */
  item: GhostItem | null;
  /** The item was stored by this run. */
  created: boolean;
}

export interface RunOptions {
  actionId: string;
  /** A feed item (stored on the first action) or the key of a stored one. */
  draft?: GhostDraft;
  key?: string;
  settings: Settings;
  services: ActionServices;
  now?: number;
  /** The tab the action came from, for steps that open links in it. */
  tabId?: number;
  /** The item is the page open in the active tab (the popup): steps that open it are skipped. */
  openPage?: boolean;
  /** A snooze end the user picked, for snooze steps. */
  snoozeUntil?: number;
}

const UNDO_MS = 60_000;
/** The item before its last action (null: it was new), for Undo. Lost when the worker sleeps. */
const undos = new Map<string, { before: Snapshot | null; at: number }>();

/** Records what Undo brings back, dropping undos too old to run. */
function remember(key: string, before: Snapshot | null, now: number) {
  for (const [k, u] of undos) if (now - u.at > UNDO_MS) undos.delete(k);
  undos.set(key, { before, at: now });
}

/** Forgets every undo: the items they'd bring back have other keys now. */
export const forgetUndos = () => undos.clear();

/** How many undos are kept (for tests). */
export const undoCount = () => undos.size;

const log = (e: unknown) => console.warn('[ghostify:actions]', e);

/** The atomic actions of a step list that exist; unknown ids are skipped. */
function resolve(ids: string[]): (AtomicAction | undefined)[] {
  return ids.map((id) => {
    const a = atomicAction(id);
    if (!a) log(`unknown atomic action "${id}"`);
    return a;
  });
}

/**
 * Runs a top-level action on an item: its steps in order (`wait: false` ones are started and not
 * awaited). The item is hidden when a hiding step ran, else it stays on the site with the action's
 * button pinned; such an action run on an item it already pins removes the item (a toggle).
 */
export async function runAction(o: RunOptions): Promise<ActionResult> {
  const action = actionById(o.settings.actions, o.actionId);
  if (!action?.enabled) throw new Error(`Unknown action ${o.actionId}`);
  const key = o.key ?? (o.draft && itemKey(o.draft.host, o.draft.id));
  if (!key) throw new Error('No item');
  const now = o.now ?? Date.now();
  const existing = await getItem(key);
  if (!existing && !o.draft) throw new Error(`Unknown item ${key}`);
  const before = existing ? ((await snapshot(key)) ?? null) : null;
  const atoms = resolve(action.steps.map((s) => s.atomic));
  const hides = atoms.some((a) => a?.hides);
  remember(key, before, now);

  if (existing && !hides && existing.pin === action.id) {
    await unghost(key);
    return { key, item: null, created: false };
  }
  const item = existing ?? (await ghostify(o.draft as GhostDraft, now));
  const ctx: ActionCtx = {
    item,
    settings: o.settings,
    now,
    tabId: o.tabId,
    snoozeUntil: o.snoozeUntil,
    services: o.services,
    patch: async (p) => {
      ctx.item = await patchItem(key, p, now);
      return ctx.item;
    },
  };
  for (const [n, step] of action.steps.entries()) {
    const a = atoms[n];
    if (!a || (o.openPage && a.opens)) continue;
    const p = a.run(ctx, paramsFor(a, step.params));
    if (step.wait) await p;
    else p.catch(log);
  }
  await ctx.patch({ pin: hides ? undefined : action.id });
  return { key, item: ctx.item, created: !existing };
}

/** Unghostifies an item (out of its list, a plain post again), so `undoAction` can put it back. */
export async function unghostItem(key: string, now = Date.now()): Promise<void> {
  const before = (await snapshot(key)) ?? null;
  if (before) remember(key, before, now);
  await unghost(key);
}

/** Undoes the last action on an item within a minute: puts it back as it was, or removes it. */
export async function undoAction(key: string, now = Date.now()): Promise<boolean> {
  const u = undos.get(key);
  undos.delete(key);
  if (!u || now - u.at > UNDO_MS) return false;
  if (u.before) await restore(u.before);
  else await unghost(key);
  return true;
}
