import { permalinkId, shortItemId } from 'feedgrab';
import { db, type GhostItem } from './db';
import { isShortId, itemKey, shortKey, splitKey } from './keys';
import { type Move, moveItems } from './move';

/**
 * How long the ids of this library's posts are. Libraries from before Ghostify 10 have `short` ids
 * until the user runs the upgrade (`src/upgrades/10.0.0.ts`); new and empty ones have `long` ids.
 * Pages always send long ids, and a post is found under either, so nothing else needs to know.
 */
export type IdFormat = 'short' | 'long';

const KEY = 'idFormat';

/** The library's format; one that has none recorded has long ids when it is empty. Only reads. */
export async function readIdFormat(): Promise<IdFormat> {
  const known = (await db.meta.get(KEY))?.value;
  if (known) return known as IdFormat;
  return (await db.items.count()) || (await db.kept.count()) ? 'short' : 'long';
}

/**
 * The library's format, recorded when it wasn't, for whoever is about to save a post: a library
 * that was empty until now keeps its long ids once it holds some.
 */
export async function idFormat(): Promise<IdFormat> {
  if (await db.meta.get(KEY)) return readIdFormat();
  return db.transaction('rw', db.meta, db.items, db.kept, async () => {
    const format = await readIdFormat();
    await db.meta.put({ key: KEY, value: format });
    return format;
  });
}

export const setIdFormat = (format: IdFormat) => db.meta.put({ key: KEY, value: format });

/** The key each post is stored under, by the key asked for; posts that aren't stored are left out. */
async function findKeys(
  table: 'items' | 'kept',
  keys: readonly string[],
): Promise<Map<string, string>> {
  const has = async (ks: string[]) =>
    new Set((await db.table(table).where('key').anyOf(ks).primaryKeys()) as string[]);
  const found = new Map<string, string>();
  const exact = await has([...new Set(keys)]);
  const rest = keys.filter((k) => !exact.has(k));
  const short = rest.length ? await has([...new Set(rest.map(shortKey))]) : new Set<string>();
  for (const k of keys) {
    if (exact.has(k)) found.set(k, k);
    else if (short.has(shortKey(k))) found.set(k, shortKey(k));
  }
  return found;
}

/** The first of these posts that is stored, whichever id it has. */
export async function findItem(keys: readonly string[]): Promise<GhostItem | undefined> {
  const found = await findKeys('items', keys);
  const key = keys.map((k) => found.get(k)).find((k) => k !== undefined);
  return key === undefined ? undefined : db.items.get(key);
}

/** The stored items of `ids` on `host`, in their order. */
export async function itemsOf(
  host: string,
  ids: readonly string[],
): Promise<(GhostItem | undefined)[]> {
  const keys = ids.map((id) => itemKey(host, id));
  const found = await findKeys('items', keys);
  return db.items.bulkGet(keys.map((k) => found.get(k) ?? k));
}

/** The key a post is stored under, or will be when it is saved. */
export async function storedKey(key: string): Promise<string> {
  const found = (await findKeys('items', [key])).get(key);
  if (found) return found;
  return (await idFormat()) === 'short' ? shortKey(key) : key;
}

/** A post from a page, with the id it is stored under (or will be). */
export async function withStoredId<T extends { host: string; id: string }>(draft: T): Promise<T> {
  const { id } = splitKey(await storedKey(itemKey(draft.host, draft.id)));
  return id === draft.id ? draft : { ...draft, id };
}

/** Whether the user rescued this post from an auto rule ("Not this"). */
export const isKept = async (key: string): Promise<boolean> =>
  (await findKeys('kept', [key])).has(key);

/**
 * The key of a post now: a key from before the library was upgraded finds the post under its long
 * id (an AI job, a viewer's address). The key itself when no such post is stored.
 */
export async function currentKey(key: string): Promise<string> {
  if (!isShortId(splitKey(key).id) || (await db.items.get(key))) return key;
  return (await db.items.where('key').startsWith(key).first())?.key ?? key;
}

/**
 * In an upgraded library, gives posts that still have a short id (they have no link to make the
 * long one from) the long one, now that a page shows them. Returns how many.
 */
export async function convertSeen(host: string, ids: readonly string[]): Promise<number> {
  if ((await idFormat()) === 'short') return 0;
  const keys = ids.map((id) => itemKey(host, id));
  const moves: Move[] = [];
  for (const table of ['items', 'kept'] as const)
    for (const [to, from] of await findKeys(table, keys))
      if (from !== to && !moves.some((m) => m.from === from))
        moves.push({ from, to, id: splitKey(to).id });
  if (moves.length) await moveItems(moves);
  return moves.length;
}

/** The long id of a post with a short one, when its link says so (undefined: it has no link). */
export function longIdOf(item: Pick<GhostItem, 'id' | 'url'>): string | undefined {
  const { id, url } = item;
  if (!url || !isShortId(id)) return undefined;
  const long = permalinkId(url);
  return shortItemId(long) === id ? long : undefined;
}

/** A row of `items` or `kept` from a backup, under the id this library gives its post. */
export function inFormat<T extends { key: string; id?: string; url?: string }>(
  row: T,
  format: IdFormat,
): T {
  const { host, id } = splitKey(row.key);
  const next =
    format === 'short'
      ? shortItemId(id)
      : (longIdOf({ id, ...(row.url && { url: row.url }) }) ?? id);
  if (next === id) return row;
  return { ...row, key: itemKey(host, next), ...(row.id !== undefined && { id: next }) };
}
