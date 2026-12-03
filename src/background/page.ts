import type { Readable } from '../feed/reader';
import { type ContentRow, db, type GhostDraft, type GhostItem, type ItemState } from '../store/db';
import { ghostify, setState } from '../store/items';

/** What the popup sends to keep the open page in a list. */
export interface SavePageRequest {
  /** The page as an item (`extractItem` of feedgrab's description). */
  draft: GhostDraft;
  /** Keys a stored item of this page may have (feedgrab ids); the first stored one is moved. */
  keys: string[];
  state: ItemState;
  /** Required for `snoozed`: when the snooze ends. */
  snoozeUntil?: number;
  /** The page's readable article, read from the open tab ("Offline copy"). */
  article?: Readable;
}

/**
 * Keeps the open page in a list: an item already stored under one of its keys (from a feed, or an
 * earlier save) moves there, else the page is stored. The article, when given, is its offline copy.
 */
export async function savePage(
  req: SavePageRequest,
  now = Date.now(),
): Promise<{ item: GhostItem; created: boolean }> {
  if (req.state === 'snoozed' && !(req.snoozeUntil && req.snoozeUntil > now))
    throw new Error('snoozeUntil must be in the future');
  const known = await db.items.bulkGet(req.keys);
  let key = known.find((i) => i)?.key;
  const created = !key;
  if (!key) key = (await ghostify(req.draft, now)).key;
  const item = await setState(key, req.state, req.snoozeUntil, now);
  if (req.article) {
    const old = await db.contents.get(key);
    const url = item.url ?? req.draft.url ?? '';
    const row: ContentRow = { ...old, ...req.article, key, url, fetchedAt: now };
    await db.contents.put(row);
  }
  return { item, created };
}
