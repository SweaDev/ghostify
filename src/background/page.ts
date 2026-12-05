import type { ActionServices } from '../actions/define';
import { type ActionResult, runAction } from '../actions/run';
import type { Readable } from '../feed/reader';
import { actionById } from '../store/actions';
import { type ContentRow, db, type GhostDraft } from '../store/db';
import { itemKey } from '../store/items';
import type { Settings } from '../store/settings';

/** What the popup sends to run an action on the open page. */
export interface SavePageRequest {
  /** The page as an item (`extractItem` of feedgrab's description). */
  draft: GhostDraft;
  /** Keys a stored item of this page may have (feedgrab ids); the first stored one is used. */
  keys: string[];
  /** The top-level action to run on the page. */
  actionId: string;
  /** A snooze end picked in the popup; it replaces the action's snooze days. */
  snoozeUntil?: number;
  /** The page's readable article, read from the open tab ("Offline copy"). */
  article?: Readable;
}

/**
 * Runs an action on the open page: on the item already stored under one of its keys (from a feed,
 * or an earlier save), else on the page, stored once. The article, when given, is its offline
 * copy, written before the steps run so AI steps read it. Steps that open the page are skipped.
 */
export async function savePage(
  req: SavePageRequest,
  settings: Settings,
  services: ActionServices,
  now = Date.now(),
): Promise<ActionResult> {
  if (!actionById(settings.actions, req.actionId)?.enabled)
    throw new Error(`Unknown action ${req.actionId}`);
  if (req.snoozeUntil !== undefined && !(req.snoozeUntil > now))
    throw new Error('snoozeUntil must be in the future');
  const known = (await db.items.bulkGet(req.keys)).find((i) => i);
  const key = known?.key ?? itemKey(req.draft.host, req.draft.id);
  if (req.article) {
    const old = await db.contents.get(key);
    const url = known?.url ?? req.draft.url ?? '';
    const row: ContentRow = { ...old, ...req.article, key, url, fetchedAt: now };
    await db.contents.put(row);
  }
  return runAction({
    key,
    draft: req.draft,
    actionId: req.actionId,
    settings,
    services,
    now,
    openPage: true,
    snoozeUntil: req.snoozeUntil,
  });
}
