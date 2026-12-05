import type { GhostItem } from '../store/db';
import type { Settings } from '../store/settings';

/** Option values of one step, by option name. */
export type Params = Record<string, string | number>;

/** Background services an atomic action may use (faked in tests). */
export interface ActionServices {
  /** Summary and tags (general model); no-op while AI is off. */
  enrich(key: string): Promise<void>;
  /** Semantic index embedding; no-op while AI is off. */
  embed(key: string): Promise<void>;
  /** Writes text to the clipboard. */
  copy(text: string): Promise<void>;
}

/** What an atomic action works on: the stored item (it exists before the first step runs). */
export interface ActionCtx {
  item: GhostItem;
  settings: Settings;
  now: number;
  /** The tab the action came from (a feed's page or the Ghostify page); unset from the popup. */
  tabId?: number;
  /** A snooze end the user picked (the popup's snooze times); it replaces the step's days. */
  snoozeUntil?: number;
  /** Writes to the item (undefined removes a field) and updates `ctx.item`. */
  patch(p: Partial<GhostItem>): Promise<GhostItem>;
  services: ActionServices;
}

/**
 * One option of an atomic action, rendered by Settings → Actions. `tab` is a tab id, picked from
 * the tabs in settings (`targetTabs`); the action checks it when it runs.
 */
export interface ParamSpec {
  type: 'number' | 'select' | 'text' | 'tab';
  label: string;
  default: string | number;
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
}

/**
 * One small step a top-level action is made of. Each lives in its own file in `atomic/`, named
 * after its id, as `export default defineAtomic({...})`.
 */
export interface AtomicAction {
  id: string;
  label: string;
  description: string;
  params?: Record<string, ParamSpec>;
  /** It hides the item on the site (an action without such a step pins its button instead). */
  hides?: true;
  /** It opens the item's page, so it is skipped for a page that is already open (the popup). */
  opens?: true;
  run(ctx: ActionCtx, params: Params): Promise<void>;
}

export const defineAtomic = (a: AtomicAction): AtomicAction => a;
