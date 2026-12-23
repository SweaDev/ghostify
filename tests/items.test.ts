import { db, type GhostDraft, type GhostItem, upgradeItem } from '@/src/store/db';
import {
  countByState,
  expireSnoozes,
  feedState,
  ghostify,
  laterEnd,
  listItems,
  listLater,
  listQueued,
  moveLater,
  moveState,
  patchItem,
  rehomeOrphans,
  restore,
  setState,
  snapshot,
  unghost,
} from '@/src/store/items';

const draft = (id: string, extra: Partial<GhostDraft> = {}): GhostDraft => ({
  id,
  host: 'dev.to',
  siteId: 'devto',
  view: 'loggedOut',
  title: `Post ${id}`,
  excerpt: `Excerpt for ${id}`,
  ...extra,
});

beforeEach(async () => {
  await db.items.clear();
  await db.embeddings.clear();
});

describe('items repository', () => {
  it('lists one state newest first through its index and stops at the limit', async () => {
    for (let i = 0; i < 6; i++) await ghostify(draft(`p${i}`), 100 + i);
    await setState('dev.to:p5', 'later', undefined, 200);
    const ghosts = await listItems({ state: 'ghost', limit: 3 });
    expect(ghosts.map((i) => i.id)).toEqual(['p4', 'p3', 'p2']);
    expect((await listItems({ state: 'later' })).map((i) => i.id)).toEqual(['p5']);
    expect((await listItems({ state: 'ghost', text: 'post p1' })).map((i) => i.id)).toEqual(['p1']);
  });

  it('ghostifies idempotently by key', async () => {
    const a = await ghostify(draft('a'), 1);
    const again = await ghostify(draft('a', { title: 'changed' }), 2);
    expect(again).toEqual(a);
    expect(a).toMatchObject({ key: 'dev.to:a', state: 'ghost', createdAt: 1 });
  });

  it('unghosts and reports hidden ids and pins', async () => {
    await ghostify(draft('a'));
    await ghostify(draft('b'));
    await ghostify(draft('c'));
    await patchItem('dev.to:c', { state: 'bookmark', pin: 'bookmark-only' });
    await patchItem('dev.to:b', { state: 'later' });
    expect(await feedState('dev.to', ['a', 'b', 'c', 'd'])).toEqual({
      hidden: ['a', 'b'],
      pins: { c: 'bookmark-only' },
      states: { a: 'ghost', b: 'later' },
    });
    await unghost('dev.to:a');
    expect((await feedState('dev.to', ['a', 'b'])).hidden).toEqual(['b']);
    expect(await feedState('other.test', ['b'])).toEqual({ hidden: [], pins: {}, states: {} });
  });

  it('patches items, removing undefined fields', async () => {
    await ghostify(draft('a'), 1);
    await patchItem('dev.to:a', { pin: 'x', order: 3 }, 2);
    const p = await patchItem('dev.to:a', { pin: undefined }, 3);
    expect(p).toMatchObject({ order: 3, updatedAt: 3 });
    expect('pin' in p).toBe(false);
    expect((await db.items.get('dev.to:a'))?.pin).toBeUndefined();
    await expect(patchItem('dev.to:x', {})).rejects.toThrow();
  });

  it('puts new Later items at the end', async () => {
    expect(await laterEnd()).toBe(1);
    await ghostify(draft('a'));
    await ghostify(draft('b'));
    await patchItem('dev.to:a', { state: 'later', order: 5 });
    await patchItem('dev.to:b', { state: 'bookmark', order: 9 });
    expect(await laterEnd()).toBe(6);
  });

  it('keeps Later in its own order, moves items and lists the first ones', async () => {
    for (const id of ['a', 'b', 'c', 'd']) {
      await ghostify(draft(id));
      await setState(`dev.to:${id}`, 'later');
    }
    const ids = async (limit?: number) => (await listLater(limit)).map((i) => i.id);
    expect(await ids()).toEqual(['a', 'b', 'c', 'd']);
    expect(await ids(2)).toEqual(['a', 'b']);
    await moveLater('dev.to:d', 0);
    expect(await ids()).toEqual(['d', 'a', 'b', 'c']);
    await moveLater('dev.to:d', 99);
    expect(await ids()).toEqual(['a', 'b', 'c', 'd']);
    await moveLater('dev.to:b', 2);
    expect((await listItems({ state: 'later' })).map((i) => i.id)).toEqual(['a', 'c', 'b', 'd']);
    expect((await listLater()).map((i) => i.order)).toEqual([1, 2, 3, 4]);
    await moveLater('dev.to:zz', 0);
    expect(await ids()).toEqual(['a', 'c', 'b', 'd']);
  });

  it('maps pre-v4 items to v4 states', () => {
    const base = { key: 'k', createdAt: 7 } as GhostItem;
    expect(upgradeItem({ ...base, state: 'ghost', returnedAt: 3 })).toEqual({
      ...base,
      state: 'bookmark',
      index: 1,
    });
    const auto = { ruleId: 'r', criteria: 'c', confidence: 1 };
    expect(upgradeItem({ ...base, state: 'ghost', auto })).toMatchObject({ state: 'ghost' });
    expect(upgradeItem({ ...base, state: 'snoozed' })).toMatchObject({ snoozeEnd: 'bookmark' });
    expect(upgradeItem({ ...base, state: 'later' })).toMatchObject({ order: 7, index: 1 });
  });

  it('moves between states and validates snooze', async () => {
    await ghostify(draft('a'));
    expect((await setState('dev.to:a', 'later')).state).toBe('later');
    await expect(setState('dev.to:a', 'snoozed', 5, 10)).rejects.toThrow();
    const s = await setState('dev.to:a', 'snoozed', 100, 10);
    expect(s).toMatchObject({ state: 'snoozed', snoozeUntil: 100 });
    expect((await setState('dev.to:a', 'ghost')).snoozeUntil).toBeUndefined();
    await expect(setState('dev.to:x', 'later')).rejects.toThrow();
  });

  it('stamps when an item is queued, lists Queued latest first and clears it on leaving', async () => {
    for (const id of ['a', 'b', 'c']) await ghostify(draft(id), 1);
    expect((await setState('dev.to:a', 'queued', undefined, 100)).queuedAt).toBe(100);
    await setState('dev.to:b', 'queued', undefined, 300);
    await setState('dev.to:c', 'tab-x');
    expect(await moveState('tab-x', 'queued', 200)).toBe(1);
    expect((await listQueued()).map((i) => i.id)).toEqual(['b', 'c', 'a']);
    expect((await listQueued(2)).map((i) => i.id)).toEqual(['b', 'c']);
    // Queued again: the new time.
    await setState('dev.to:a', 'queued', undefined, 400);
    expect((await listQueued(1)).map((i) => i.id)).toEqual(['a']);
    expect((await setState('dev.to:a', 'later')).queuedAt).toBeUndefined();
    await moveState('queued', 'ghost');
    expect(await db.items.filter((i) => i.queuedAt !== undefined).count()).toBe(0);
    // An item without a time (from a backup) counts from when it changed.
    await patchItem('dev.to:b', { state: 'queued' }, 500);
    expect(await listQueued()).toMatchObject([{ id: 'b', updatedAt: 500 }]);
  });

  it('ends snoozes: unghostified, or a hidden bookmark when snoozed before v4', async () => {
    for (const id of ['a', 'b', 'c']) await ghostify(draft(id));
    await setState('dev.to:a', 'snoozed', 100, 10);
    await setState('dev.to:b', 'snoozed', 300, 10);
    await setState('dev.to:c', 'snoozed', 150, 10);
    await patchItem('dev.to:c', { snoozeEnd: 'bookmark' });
    expect(await expireSnoozes(200)).toBe(2);
    const [a, b, c] = await db.items.bulkGet(['dev.to:a', 'dev.to:b', 'dev.to:c']);
    expect(a).toBeUndefined();
    expect(b?.state).toBe('snoozed');
    expect(c).toMatchObject({ state: 'bookmark' });
    expect(c?.snoozeUntil).toBeUndefined();
    expect(c?.snoozeEnd).toBeUndefined();
    expect(await countByState()).toEqual({
      queued: 0,
      ghost: 0,
      bookmark: 1,
      later: 0,
      snoozed: 1,
      viewed: 0,
    });
  });

  it('lists newest first with filters', async () => {
    await ghostify(draft('a', { author: 'Ada' }), 1);
    await ghostify(draft('b', { host: 'x.test' }), 2);
    await ghostify(draft('c'), 3);
    await setState('dev.to:c', 'later');
    expect((await listItems()).map((i) => i.id)).toEqual(['c', 'b', 'a']);
    expect((await listItems({ state: 'ghost' })).map((i) => i.id)).toEqual(['b', 'a']);
    expect((await listItems({ host: 'dev.to' })).map((i) => i.id)).toEqual(['c', 'a']);
    expect((await listItems({ text: 'ada post' })).map((i) => i.id)).toEqual(['a']);
    expect((await listItems({ limit: 1 })).map((i) => i.id)).toEqual(['c']);
  });

  it('filters by content kind; items without one are posts', async () => {
    await ghostify(draft('old'), 1);
    await ghostify(draft('v', { kind: 'video', media: { kind: 'video', provider: 'youtube' } }), 2);
    await ghostify(draft('p', { kind: 'post' }), 3);
    expect((await listItems({ kind: 'post' })).map((i) => i.id)).toEqual(['p', 'old']);
    expect((await listItems({ kind: 'video' })).map((i) => i.id)).toEqual(['v']);
    expect(await db.items.where('kind').equals('video').count()).toBe(1);
  });
});

describe('listHosts', () => {
  it('returns distinct sorted hosts', async () => {
    const { listHosts } = await import('@/src/store/items');
    await ghostify(draft('a', { host: 'x.test' }));
    await ghostify(draft('b'));
    await ghostify(draft('c'));
    expect(await listHosts()).toEqual(['dev.to', 'x.test']);
  });
});

describe('rescue', () => {
  it('"Not this" unghosts the item and keeps it from rules', async () => {
    const { rescue } = await import('@/src/store/items');
    await db.kept.clear();
    await ghostify(draft('a'));
    await rescue('dev.to:a');
    expect(await db.items.get('dev.to:a')).toBeUndefined();
    expect(await db.kept.get('dev.to:a')).toBeDefined();
  });

  it('keeps items in tabs of the user’s own, counted with the built-in lists', async () => {
    for (const id of ['a', 'b', 'c']) await ghostify(draft(id));
    await setState('dev.to:a', 'tab-recipes');
    await setState('dev.to:b', 'tab-recipes');
    expect((await listItems({ state: 'tab-recipes' })).map((i) => i.id).sort()).toEqual(['a', 'b']);
    expect(await countByState()).toEqual({
      queued: 0,
      ghost: 1,
      bookmark: 0,
      later: 0,
      snoozed: 0,
      viewed: 0,
      'tab-recipes': 2,
    });
  });

  it('moves a whole list, to the end of Later in order, and never to Snoozed', async () => {
    for (const id of ['a', 'b', 'c']) await ghostify(draft(id));
    await setState('dev.to:c', 'later');
    await setState('dev.to:a', 'tab-x');
    await setState('dev.to:b', 'tab-x');
    await patchItem('dev.to:a', { pin: 'custom-1' });
    expect(await moveState('tab-x', 'later', 50)).toBe(2);
    const later = await listLater();
    expect(later.map((i) => i.id)).toEqual(['c', 'a', 'b']);
    expect(later[1]).toMatchObject({ updatedAt: 50 });
    expect(later[1]?.pin).toBeUndefined();
    await expect(moveState('later', 'snoozed')).rejects.toThrow('Snoozed');
    expect(await moveState('later', 'later')).toBe(0);
  });

  it('moves items of lists that are gone to Ghostified', async () => {
    for (const id of ['a', 'b', 'c']) await ghostify(draft(id));
    await setState('dev.to:a', 'tab-kept');
    await setState('dev.to:b', 'tab-gone');
    await setState('dev.to:c', 'bookmark');
    expect(await rehomeOrphans(['tab-kept'])).toBe(1);
    const [a, b, c] = await db.items.bulkGet(['dev.to:a', 'dev.to:b', 'dev.to:c']);
    expect([a?.state, b?.state, c?.state]).toEqual(['tab-kept', 'ghost', 'bookmark']);
  });
});

it('undoing an unghostify brings back everything it deleted, the thumbnail too', async () => {
  const { key } = await ghostify(draft('undo'));
  await db.embeddings.put({ key, model: 'm', dim: 1, vector: [1] });
  await db.contents.put({ key, url: 'u', title: 't', html: '', text: 'x', fetchedAt: 1 });
  await db.thumbs.put({
    key,
    data: new ArrayBuffer(1),
    type: 'image/webp',
    width: 1,
    height: 1,
    src: 's',
    at: 1,
  });
  const before = await snapshot(key);
  await unghost(key);
  for (const t of [db.items, db.embeddings, db.contents, db.thumbs])
    expect(await t.get(key)).toBeUndefined();
  if (before) await restore(before);
  for (const t of [db.items, db.embeddings, db.contents, db.thumbs])
    expect(await t.get(key)).toMatchObject({ key });
});
