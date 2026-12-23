import type { ActionServices } from '../actions/define';
import { type ActionResult, runAction } from '../actions/run';
import type { SavePageRequest } from '../messaging';
import { actionById } from '../store/actions';
import { type ContentRow, db } from '../store/db';
import { findItem, withStoredId } from '../store/id-format';
import { itemKey } from '../store/keys';
import type { Settings } from '../store/settings';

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
  const known = await findItem(req.keys);
  const draft = await withStoredId(req.draft);
  const key = known?.key ?? itemKey(draft.host, draft.id);
  if (req.article) {
    const old = await db.contents.get(key);
    const url = known?.url ?? req.draft.url ?? '';
    const row: ContentRow = { ...old, ...req.article, key, url, fetchedAt: now };
    await db.contents.put(row);
  }
  return runAction({
    key,
    draft,
    actionId: req.actionId,
    settings,
    services,
    now,
    openPage: true,
    snoozeUntil: req.snoozeUntil,
  });
}
