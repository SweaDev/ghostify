import { Dexie } from 'dexie';
import type { ContentKind } from 'feedgrab';
import {
  type BuiltinState,
  type ContentRow,
  db,
  type Embedding,
  type GhostDraft,
  type GhostItem,
  ITEM_STATES,
  type ItemState,
  type ThumbRow,
} from './db';

export interface ListQuery {
  state?: ItemState;
  host?: string;
  tag?: string;
  text?: string;
  /** Content kind; items stored without one count as posts. */
  kind?: ContentKind;
  limit?: number;
}

export const itemKey = (host: string, id: string) => `${host}:${id}`;

/** Stores a ghost item; ghostifying a known item returns it unchanged. */
export async function ghostify(draft: GhostDraft, now = Date.now()): Promise<GhostItem> {
  const key = itemKey(draft.host, draft.id);
  return db.transaction('rw', db.items, async () => {
    const existing = await db.items.get(key);
    if (existing) return existing;
    const item: GhostItem = { ...draft, key, state: 'ghost', createdAt: now, updatedAt: now };
    await db.items.add(item);
    return item;
  });
}

export async function unghost(key: string): Promise<void> {
  await db.transaction('rw', [db.items, db.embeddings, db.contents, db.thumbs], async () => {
    await db.items.delete(key);
    await db.embeddings.delete(key);
    await db.contents.delete(key);
    await db.thumbs.delete(key);
  });
}

/** Everything `unghost` deletes, so it can be undone. */
export interface Snapshot {
  item: GhostItem;
  embedding?: Embedding;
  content?: ContentRow;
  thumb?: ThumbRow;
}

export async function snapshot(key: string): Promise<Snapshot | undefined> {
  const [item, embedding, content, thumb] = await Promise.all([
    db.items.get(key),
    db.embeddings.get(key),
    db.contents.get(key),
    db.thumbs.get(key),
  ]);
  return item && { item, embedding, content, thumb };
}

export async function restore(s: Snapshot): Promise<void> {
  await db.transaction('rw', [db.items, db.embeddings, db.contents, db.thumbs], async () => {
    await db.items.put(s.item);
    if (s.embedding) await db.embeddings.put(s.embedding);
    if (s.content) await db.contents.put(s.content);
    if (s.thumb) await db.thumbs.put(s.thumb);
  });
}

/** "Not this": unghosts an auto-ghostified item and stops rules from ghostifying it again. */
export async function rescue(key: string): Promise<void> {
  await unghost(key);
  await db.kept.put({ key, at: Date.now() });
}

export async function getItem(key: string): Promise<GhostItem | undefined> {
  return db.items.get(key);
}

export async function updateItem(key: string, patch: Partial<GhostItem>): Promise<void> {
  await db.items.update(key, { ...patch, updatedAt: Date.now() });
}

/** Patches an item and returns it (undefined values remove a field). Throws for an unknown item. */
export async function patchItem(
  key: string,
  patch: Partial<GhostItem>,
  now = Date.now(),
): Promise<GhostItem> {
  return db.transaction('rw', db.items, async () => {
    const item = await db.items.get(key);
    if (!item) throw new Error(`Unknown item ${key}`);
    const next = { ...item, ...patch, updatedAt: now } as GhostItem;
    for (const k of Object.keys(patch) as (keyof GhostItem)[])
      if (patch[k] === undefined) delete next[k];
    await db.items.put(next);
    return next;
  });
}

/** The `order` that puts an item at the end of Later. */
export async function laterEnd(): Promise<number> {
  const last = await db.items
    .where('[state+order]')
    .between(['later', Dexie.minKey], ['later', Dexie.maxKey])
    .last();
  return (last?.order ?? 0) + 1;
}

/** Later items in their order, at most `limit`. */
export async function listLater(limit?: number): Promise<GhostItem[]> {
  const q = db.items
    .where('[state+order]')
    .between(['later', Dexie.minKey], ['later', Dexie.maxKey]);
  return (limit ? q.limit(limit) : q).toArray();
}

/** Moves a Later item to position `to` (0 is the top) and renumbers Later 1..n. */
export async function moveLater(key: string, to: number, now = Date.now()): Promise<void> {
  await db.transaction('rw', db.items, async () => {
    const list = await listLater();
    const from = list.findIndex((i) => i.key === key);
    if (from < 0) return;
    const [item] = list.splice(from, 1);
    list.splice(Math.max(0, Math.min(to, list.length)), 0, item as GhostItem);
    await Promise.all(
      list.map((i, n) =>
        i.order === n + 1 ? undefined : db.items.update(i.key, { order: n + 1, updatedAt: now }),
      ),
    );
  });
}

/** When an item moved to `state` was queued: now for Queued, else none. */
export const queuedAt = (state: ItemState, now: number) => (state === 'queued' ? now : undefined);

/** Queued items, the most recently queued first (items without a time by when they changed). */
export async function listQueued(limit?: number): Promise<GhostItem[]> {
  const items = await db.items.where('state').equals('queued').toArray();
  const at = (i: GhostItem) => i.queuedAt ?? i.updatedAt;
  items.sort((a, b) => at(b) - at(a));
  return limit ? items.slice(0, limit) : items;
}

/**
 * Moves an item between tabs. `snoozed` needs `snoozeUntil`; `later` adds it at the end; `queued`
 * stamps when.
 */
export async function setState(
  key: string,
  state: ItemState,
  snoozeUntil?: number,
  now = Date.now(),
): Promise<GhostItem> {
  if (state === 'snoozed' && !(snoozeUntil && snoozeUntil > now)) {
    throw new Error('snoozeUntil must be in the future');
  }
  const n = await db.items.update(key, {
    state,
    snoozeUntil: state === 'snoozed' ? snoozeUntil : undefined,
    snoozeEnd: undefined,
    order: state === 'later' ? await laterEnd() : undefined,
    queuedAt: queuedAt(state, now),
    pin: undefined,
    updatedAt: now,
  });
  const item = n ? await db.items.get(key) : undefined;
  if (!item) throw new Error(`Unknown item ${key}`);
  return item;
}

/**
 * Ends due snoozes: the item is unghostified (it shows on the site again), or, when snoozed before
 * v4, becomes a hidden bookmark. Returns how many ended.
 */
export async function expireSnoozes(now = Date.now()): Promise<number> {
  const due = await db.items
    .where('snoozeUntil')
    .belowOrEqual(now)
    .and((i) => i.state === 'snoozed')
    .toArray();
  for (const i of due) {
    if (i.snoozeEnd === 'bookmark') {
      await patchItem(
        i.key,
        { state: 'bookmark', snoozeUntil: undefined, snoozeEnd: undefined, pin: undefined },
        now,
      );
    } else await unghost(i.key);
  }
  return due.length;
}

/** What the feed shows of `ids` on `host`: the ids to hide, and the pinned action of the others. */
export async function feedState(
  host: string,
  ids: string[],
): Promise<{
  hidden: string[];
  pins: Record<string, string>;
  states: Record<string, ItemState>;
}> {
  const found = await db.items.bulkGet(ids.map((id) => itemKey(host, id)));
  const hidden: string[] = [];
  const pins: Record<string, string> = {};
  const states: Record<string, ItemState> = {};
  ids.forEach((id, n) => {
    const i = found[n];
    if (!i) return;
    if (i.pin) pins[id] = i.pin;
    else {
      hidden.push(id);
      states[id] = i.state;
    }
  });
  return { hidden, pins, states };
}

function matchesText(item: GhostItem, text: string): boolean {
  const hay = [item.title, item.excerpt, item.author, item.summary, ...(item.tags ?? [])]
    .join(' ')
    .toLowerCase();
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

/** Items newest first (Later in its order), filtered by state, host, tag and keywords (all words). */
export async function listItems(q: ListQuery = {}): Promise<GhostItem[]> {
  const text = q.text?.trim();
  // Newest first within one state via the [state+createdAt] index (Later: in its own order);
  // stops at `limit`.
  const all =
    q.state === 'later'
      ? db.items.where('[state+order]').between(['later', Dexie.minKey], ['later', Dexie.maxKey])
      : q.state
        ? db.items
            .where('[state+createdAt]')
            .between([q.state, Dexie.minKey], [q.state, Dexie.maxKey])
            .reverse()
        : db.items.orderBy('createdAt').reverse();
  const items = all.filter(
    (i) =>
      (!q.host || i.host === q.host) &&
      (!q.tag || !!i.tags?.includes(q.tag)) &&
      (!q.kind || (i.kind ?? 'post') === q.kind) &&
      (!text || matchesText(i, text)),
  );
  return (q.limit ? items.limit(q.limit) : items).toArray();
}

/** How many items each list holds: every built-in list, and every other state items are in. */
export async function countByState(): Promise<
  Record<BuiltinState, number> & Partial<Record<string, number>>
> {
  const stored = (await db.items.orderBy('state').uniqueKeys()) as string[];
  const states = [...new Set<string>([...ITEM_STATES, ...stored])];
  const counts = await Promise.all(states.map((s) => db.items.where('state').equals(s).count()));
  return Object.fromEntries(states.map((s, n) => [s, counts[n]])) as Record<BuiltinState, number>;
}

/**
 * Moves every item of one list to another (not Snoozed, which needs a time), as when a tab is
 * deleted; items moved to Later go to its end, and to Queued are stamped now. Returns how many moved.
 */
export async function moveState(from: ItemState, to: ItemState, now = Date.now()): Promise<number> {
  if (to === 'snoozed') throw new Error('Items can not be moved to Snoozed without a time');
  if (from === to) return 0;
  return db.transaction('rw', db.items, async () => {
    const keys = (await db.items.where('state').equals(from).primaryKeys()) as string[];
    let order = to === 'later' ? await laterEnd() : undefined;
    for (const key of keys) {
      await db.items.update(key, {
        state: to,
        snoozeUntil: undefined,
        snoozeEnd: undefined,
        order,
        queuedAt: queuedAt(to, now),
        pin: undefined,
        updatedAt: now,
      });
      if (order !== undefined) order++;
    }
    return keys.length;
  });
}

/** Moves items whose list is gone (not built in, not in `known`) to Ghostified. */
export async function rehomeOrphans(known: Iterable<string>, now = Date.now()): Promise<number> {
  const keep = new Set<string>([...ITEM_STATES, ...known]);
  const stored = (await db.items.orderBy('state').uniqueKeys()) as ItemState[];
  let n = 0;
  for (const s of stored) if (!keep.has(s)) n += await moveState(s, 'ghost', now);
  return n;
}

/** Distinct hosts that have items, sorted. */
export async function listHosts(): Promise<string[]> {
  return (await db.items.orderBy('host').uniqueKeys()) as string[];
}
