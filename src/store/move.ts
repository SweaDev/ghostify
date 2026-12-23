import { type BuiltinState, db, type GhostItem, type ItemState } from './db';

/** One stored post that gets another key, with all that belongs to it. */
export interface Move {
  from: string;
  to: string;
  id: string;
  /** Its new link, when that changes too. */
  url?: string;
}

const ACTIVE: Record<BuiltinState, number> = {
  ghost: 0,
  viewed: 1,
  bookmark: 2,
  later: 3,
  queued: 4,
  snoozed: 5,
};

/** One item from two that now share a key: the earlier one, the more active state, all tags. */
export function mergeItems(a: GhostItem, b: GhostItem): GhostItem {
  const [base, other] = a.createdAt <= b.createdAt ? [a, b] : [b, a];
  // A tab of the user's own counts like Bookmarked.
  const rank = (s: ItemState) => ACTIVE[s as BuiltinState] ?? ACTIVE.bookmark;
  const active = rank(other.state) > rank(base.state) ? other : base;
  const tags = [...new Set([...(base.tags ?? []), ...(other.tags ?? [])])];
  const { snoozeUntil: _, snoozeEnd: __, pin: ___, order: ____, queuedAt: _____, ...rest } = base;
  return {
    ...rest,
    state: active.state,
    ...(active.snoozeUntil !== undefined && { snoozeUntil: active.snoozeUntil }),
    ...(active.snoozeEnd !== undefined && { snoozeEnd: active.snoozeEnd }),
    ...(active.pin !== undefined && { pin: active.pin }),
    ...(active.order !== undefined && { order: active.order }),
    ...(active.queuedAt !== undefined && { queuedAt: active.queuedAt }),
    ...((a.index || b.index) && { index: 1 as const }),
    ...(tags.length && { tags }),
    ...(!base.summary && other.summary && { summary: other.summary }),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

/** Posts moved at once, so a large library's articles are never all in memory. */
const CHUNK = 200;

/** The tables `moveItems` writes, for callers that do more in the same transaction. */
export const MOVE_TABLES = () => [
  db.items,
  db.kept,
  db.embeddings,
  db.contents,
  db.thumbs,
  db.aiJobs,
];

/**
 * Gives posts other keys in one transaction: the items, their marks (`kept`), embeddings, contents,
 * thumbnails and AI jobs. Two posts that end up under one key become one (`mergeItems`). Returns
 * how many items moved. `now` marks them as changed (unset: they keep the time they had).
 */
export function moveItems(moves: readonly Move[], now?: number): Promise<number> {
  return db.transaction('rw', MOVE_TABLES(), async () => {
    const todo = moves.filter((m) => m.from !== m.to);
    let moved = 0;
    for (let i = 0; i < todo.length; i += CHUNK)
      moved += await moveChunk(todo.slice(i, i + CHUNK), now);
    const to = new Map(todo.map((m) => [m.from, m.to]));
    if (to.size)
      await db.aiJobs
        .filter((j) => !!j.itemKey && to.has(j.itemKey))
        .modify((j) => {
          j.itemKey = to.get(j.itemKey as string);
        });
    return moved;
  });
}

async function moveChunk(moves: Move[], now?: number): Promise<number> {
  const from = moves.map((m) => m.from);
  const to = [...new Set(moves.map((m) => m.to))];

  const items = await db.items.bulkGet(from);
  const there = new Map<string, GhostItem>();
  for (const i of await db.items.bulkGet(to)) if (i) there.set(i.key, i);
  let moved = 0;
  moves.forEach((m, n) => {
    const item = items[n];
    if (!item) return;
    moved++;
    const next = {
      ...item,
      key: m.to,
      id: m.id,
      ...(m.url !== undefined && { url: m.url }),
      ...(now !== undefined && { updatedAt: now }),
    };
    const target = there.get(m.to);
    there.set(m.to, target ? mergeItems(target, next) : next);
  });
  await db.items.bulkDelete(from);
  await db.items.bulkPut([...there.values()]);

  const marks = new Map<string, number>();
  for (const k of await db.kept.bulkGet(to)) if (k) marks.set(k.key, k.at);
  (await db.kept.bulkGet(from)).forEach((k, n) => {
    const key = moves[n]?.to as string;
    if (k) marks.set(key, Math.min(k.at, marks.get(key) ?? k.at));
  });
  await db.kept.bulkDelete(from);
  await db.kept.bulkPut([...marks].map(([key, at]) => ({ key, at })));

  // A post that is already under the new key keeps what it has.
  for (const name of ['embeddings', 'contents', 'thumbs'] as const) {
    const table = db.table<{ key: string }, string>(name);
    const taken = new Set((await table.where('key').anyOf(to).primaryKeys()) as string[]);
    const rows = (await table.bulkGet(from)).flatMap((row, n) => {
      const key = moves[n]?.to as string;
      if (!row || taken.has(key)) return [];
      taken.add(key);
      return [{ ...row, key }];
    });
    await table.bulkDelete(from);
    await table.bulkPut(rows);
  }
  return moved;
}
