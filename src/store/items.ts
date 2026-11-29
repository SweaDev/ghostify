import { Dexie } from 'dexie';
import type { ContentKind } from 'feedgrab';
import {
  type ContentRow,
  db,
  type Embedding,
  type GhostDraft,
  type GhostItem,
  ITEM_STATES,
  type ItemState,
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
}

export async function snapshot(key: string): Promise<Snapshot | undefined> {
  const [item, embedding, content] = await Promise.all([
    db.items.get(key),
    db.embeddings.get(key),
    db.contents.get(key),
  ]);
  return item && { item, embedding, content };
}

export async function restore(s: Snapshot): Promise<void> {
  await db.transaction('rw', db.items, db.embeddings, db.contents, async () => {
    await db.items.put(s.item);
    if (s.embedding) await db.embeddings.put(s.embedding);
    if (s.content) await db.contents.put(s.content);
  });
}

/** Auto-ghostifies an item unless the user rescued it before. Returns null when skipped. */
export async function autoGhostify(draft: GhostDraft, now = Date.now()): Promise<GhostItem | null> {
  if (await db.kept.get(itemKey(draft.host, draft.id))) return null;
  return ghostify(draft, now);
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

/** Moves an item between tabs. `snoozed` needs `snoozeUntil`. */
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
): Promise<{ hidden: string[]; pins: Record<string, string> }> {
  const found = await db.items.bulkGet(ids.map((id) => itemKey(host, id)));
  const hidden: string[] = [];
  const pins: Record<string, string> = {};
  ids.forEach((id, n) => {
    const i = found[n];
    if (!i) return;
    if (i.pin) pins[id] = i.pin;
    else hidden.push(id);
  });
  return { hidden, pins };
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

/** Items newest first, filtered by state, host, tag and keywords (all words must match). */
export async function listItems(q: ListQuery = {}): Promise<GhostItem[]> {
  const text = q.text?.trim();
  // Newest first within one state via the [state+createdAt] index; stops at `limit`.
  const all = q.state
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

export async function countByState(): Promise<Record<ItemState, number>> {
  const counts = await Promise.all(
    ITEM_STATES.map((s) => db.items.where('state').equals(s).count()),
  );
  return Object.fromEntries(ITEM_STATES.map((s, n) => [s, counts[n]])) as Record<ItemState, number>;
}

/** Distinct hosts that have items, sorted. */
export async function listHosts(): Promise<string[]> {
  return (await db.items.orderBy('host').uniqueKeys()) as string[];
}
