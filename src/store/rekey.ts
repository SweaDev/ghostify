import { canonicalUrl, itemIdFor, permalinkId } from 'feedgrab';
import type { Site } from '../sites/model';
import { db, type GhostItem } from './db';
import { isShortId, itemKey } from './keys';
import { type Move, moveItems } from './move';
import { takeSnapshot } from './snapshots';

/** One stored item whose post link changes under the current rules. */
export type RekeyMove = Move & { url: string };

/** The item's feed, whose query-parameter choice wins over the site's (feedgrab's rule). */
const feedOf = (site: Site, feedId?: string) =>
  feedId ? site.profiles.flatMap((e) => e.profile.feeds).find((f) => f.id === feedId) : undefined;

/**
 * Items whose saved link the site's current query-parameter rules change. Only items whose id
 * comes from their link move; text-id items and unknown sites are left alone.
 */
export function planRekey(items: GhostItem[], sites: Site[]): RekeyMove[] {
  const byId = new Map(sites.map((s) => [s.id, s]));
  return items.flatMap((item) => {
    const site = byId.get(item.siteId);
    if (!site || !item.url) return [];
    // An item keeps ids of the length it has.
    const ids = { shortIds: isShortId(item.id) };
    if (item.id !== permalinkId(item.url, ids)) return [];
    const descriptor = feedOf(site, item.feedId);
    const id = itemIdFor(item.url, { descriptor, ignoreParams: site.ignoreParams, ...ids });
    if (!id || id === item.id) return [];
    // The link that id comes from, stored with it so the item's id still comes from its link.
    const url = canonicalUrl(item.url, item.url, descriptor?.permalinkParams, site.ignoreParams);
    if (!url) return [];
    return [{ from: item.key, to: itemKey(item.host, id), id, url }];
  });
}

/** Movable items per host, for the dashboard banner. */
export async function pendingRekeys(sites: Site[]): Promise<Map<string, RekeyMove[]>> {
  const items = await db.items.filter((i) => !!i.url).toArray();
  const byHost = new Map<string, RekeyMove[]>();
  for (const m of planRekey(items, sites)) {
    const host = m.from.slice(0, m.from.indexOf(':'));
    byHost.set(host, [...(byHost.get(host) ?? []), m]);
  }
  return byHost;
}

/**
 * Moves items to the keys their links have under the current rules, after a `before-rekey`
 * snapshot, in one transaction with all that belongs to them. Returns how many items moved.
 */
export async function applyRekey(moves: RekeyMove[], now = Date.now()): Promise<number> {
  if (!moves.length) return 0;
  await takeSnapshot('before-rekey', now);
  return moveItems(moves, now);
}
