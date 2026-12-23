import { permalinkId, shortItemId } from 'feedgrab';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { handlers } from '@/src/background/handlers';
import { applyBackup, createBackup, parseBackup } from '@/src/store/backup';
import { db, type GhostItem } from '@/src/store/db';
import {
  convertSeen,
  currentKey,
  findItem,
  idFormat,
  isKept,
  readIdFormat,
  storedKey,
} from '@/src/store/id-format';
import { feedState } from '@/src/store/items';
import { shortKey } from '@/src/store/keys';
import { moveItems } from '@/src/store/move';
import { factoryReset } from '@/src/store/reset';
import { deleteSnapshot, getSnapshot, listSnapshots, restoreBackup } from '@/src/store/snapshots';
import { runUpgrade, UPGRADES, upgradeStatus } from '@/src/upgrades';

const HOST = 'news.test';
const link = (n: number) => `https://news.test/p/${n}`;
const longId = (n: number) => permalinkId(link(n));
/** A text id: its text can't be read back from the stored post. */
const TEXT = 'i_0000abc1234567890123x';
const draft = (id: string, url?: string) => ({
  id,
  host: HOST,
  siteId: 's',
  view: 'any' as const,
  title: `Post ${id}`,
  excerpt: '',
  ...(url && { url }),
});
const item = (id: string, url?: string, over: Partial<GhostItem> = {}): GhostItem => ({
  ...draft(id, url),
  key: `${HOST}:${id}`,
  state: 'ghost',
  createdAt: 1,
  updatedAt: 7,
  ...over,
});
const everything = async () =>
  Object.fromEntries(
    await Promise.all(db.tables.map(async (t) => [t.name, await t.toArray()] as const)),
  );
const upgrade = () => runUpgrade('10.0.0', 1000);
const [latest] = UPGRADES;

beforeEach(async () => {
  vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '10.0.0' } as never);
  await Promise.all(db.tables.map((t) => t.clear()));
  for (const s of await listSnapshots()) await deleteSnapshot(s.id);
});

/** A library from before 10.0: posts 1 and 2 with links, one without, and a "Not this" mark. */
async function oldLibrary() {
  const short = (n: number) => shortItemId(longId(n));
  const text = shortItemId(TEXT);
  await db.items.bulkAdd([
    item(short(1), link(1), { state: 'later', order: 3, tags: ['a'], pin: 'later' }),
    item(short(2), link(2)),
    item(text),
  ]);
  await db.kept.add({ key: `${HOST}:${short(9)}`, at: 5 });
  const key = `${HOST}:${short(1)}`;
  await db.embeddings.add({ key, model: 'm', dim: 1, vector: [1] });
  await db.contents.add({ key, url: link(1), title: 't', html: '', text: 'x', fetchedAt: 1 });
  await db.thumbs.add({
    key,
    data: new ArrayBuffer(2),
    type: 'image/webp',
    width: 1,
    height: 1,
    src: 's',
    at: 1,
  });
  await db.aiJobs.add({
    id: 'j',
    kind: 'enrich',
    label: 'L',
    itemKey: key,
    status: 'done',
    pausable: true,
    createdAt: 1,
  });
  return { short, text, key };
}

describe('the id format of a library', () => {
  it('is long when it starts empty, and stays so', async () => {
    expect(await readIdFormat()).toBe('long');
    expect(await db.meta.count()).toBe(0);
    const r = await handlers.act({ draft: draft(longId(1), link(1)), actionId: 'ghostify' });
    expect(r.key).toBe(`${HOST}:${longId(1)}`);
    expect(await readIdFormat()).toBe('long');
    expect(latest && (await upgradeStatus(latest))).toEqual({ state: 'not-needed' });
  });

  it('is short for a library from before, which works as before until it is upgraded', async () => {
    const { short, text } = await oldLibrary();
    const before = await everything();
    // A page asks with long ids and gets the posts, by those ids.
    const ids = [longId(1), longId(2), TEXT, longId(3)];
    const state = await handlers.isGhosted({ host: HOST, ids });
    expect(state).toEqual({
      hidden: [longId(2), TEXT],
      pins: { [longId(1)]: 'later' },
      states: { [longId(2)]: 'ghost', [TEXT]: 'ghost' },
    });
    expect(await everything()).toEqual({ ...before, meta: [{ key: 'idFormat', value: 'short' }] });
    // New posts get short ids, known ones are found, and "Not this" still holds.
    const r = await handlers.act({ draft: draft(longId(3), link(3)), actionId: 'ghostify' });
    expect(r.key).toBe(`${HOST}:${short(3)}`);
    await handlers.act({ draft: draft(longId(2), link(2)), actionId: 'later' });
    expect((await db.items.get(`${HOST}:${short(2)}`))?.state).toBe('later');
    const auto = { ruleId: 'r', criteria: 'c', confidence: 1 };
    expect(await handlers.autoGhostify({ ...draft(longId(9), link(9)), auto })).toBeNull();
    expect(await handlers.autoGhostify({ ...draft(TEXT), auto })).toMatchObject({ id: text });
    // Unghostify from the page, and Undo with the key it gave.
    const undo = await handlers.unghost({ key: `${HOST}:${TEXT}` });
    expect(await findItem([`${HOST}:${TEXT}`])).toBeUndefined();
    expect(await handlers.undoAction({ key: undo })).toBe(true);
    expect((await findItem([`${HOST}:${TEXT}`]))?.id).toBe(text);
    expect(await db.items.count()).toBe(4);
  });
});

describe('upgrading to long ids', () => {
  it('moves posts with all that belongs to them, and marks when', async () => {
    const { key, text } = await oldLibrary();
    expect(latest && (await upgradeStatus(latest))).toEqual({ state: 'available' });
    expect(await upgrade()).toBe(
      '2 posts upgraded. 1 post without a link will follow on their sites.',
    );
    const to = `${HOST}:${longId(1)}`;
    expect(await db.items.get(to)).toMatchObject({
      key: to,
      id: longId(1),
      url: link(1),
      state: 'later',
      order: 3,
      tags: ['a'],
      pin: 'later',
      // Not changed by the user, so a backup's copy still compares by when it was.
      updatedAt: 7,
    });
    for (const t of [db.items, db.embeddings, db.contents, db.thumbs])
      expect(await t.get(key)).toBeUndefined();
    for (const t of [db.embeddings, db.contents, db.thumbs])
      expect(await t.get(to)).toMatchObject({ key: to });
    expect((await db.aiJobs.get('j'))?.itemKey).toBe(to);
    expect(await db.items.get(`${HOST}:${text}`)).toBeDefined();
    expect(latest && (await upgradeStatus(latest))).toEqual({ state: 'done', at: 1000 });
    // Again: nothing to do, and nothing changes.
    const after = await everything();
    expect(await upgrade()).toBe('Nothing to upgrade.');
    expect(await everything()).toEqual(after);
  });

  it('converts a post without a link when a page shows it, and its "Not this" mark', async () => {
    const { short, text } = await oldLibrary();
    await upgrade();
    const ids = [longId(1), TEXT, longId(9)];
    const state = await handlers.isGhosted({ host: HOST, ids });
    expect(state.hidden).toEqual([TEXT]);
    expect(await db.items.get(`${HOST}:${TEXT}`)).toMatchObject({
      id: TEXT,
      title: `Post ${text}`,
    });
    expect(await db.items.get(`${HOST}:${text}`)).toBeUndefined();
    expect(await db.kept.get(`${HOST}:${longId(9)}`)).toEqual({
      key: `${HOST}:${longId(9)}`,
      at: 5,
    });
    expect(await db.kept.get(`${HOST}:${short(9)}`)).toBeUndefined();
    expect(await convertSeen(HOST, ids)).toBe(0);
    expect(await isKept(`${HOST}:${longId(9)}`)).toBe(true);
  });

  it('tells apart two posts whose short ids are the same', async () => {
    const twin = `${shortItemId(longId(1))}zzzzzzzzzzzzzz`;
    await oldLibrary();
    // Before: the second one is taken for the first.
    expect((await feedState(HOST, [twin])).pins[twin]).toBe('later');
    await upgrade();
    expect(await feedState(HOST, [twin])).toEqual({ hidden: [], pins: {}, states: {} });
    expect(await storedKey(`${HOST}:${twin}`)).toBe(`${HOST}:${twin}`);
  });

  it('changes nothing when it fails halfway', async () => {
    await oldLibrary();
    await idFormat();
    const before = await everything();
    const put = vi.spyOn(db.meta, 'put').mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    await expect(upgrade()).rejects.toThrow('disk full');
    put.mockRestore();
    expect(await everything()).toEqual(before);
    expect(latest && (await upgradeStatus(latest))).toEqual({ state: 'available' });
  });

  it('finds a post by a key from before (an AI job, a viewer that is open)', async () => {
    const { key } = await oldLibrary();
    expect(await currentKey(key)).toBe(key);
    await upgrade();
    expect(await currentKey(key)).toBe(`${HOST}:${longId(1)}`);
    expect(await currentKey(`${HOST}:i_zzzzzzz`)).toBe(`${HOST}:i_zzzzzzz`);
  });

  it('moves a large library quickly, in chunks', async () => {
    const n = 1500;
    await db.items.bulkAdd(
      Array.from({ length: n }, (_, i) => item(shortItemId(longId(i)), link(i))),
    );
    expect(await upgrade()).toBe(`${n} posts upgraded.`);
    expect(await db.items.count()).toBe(n);
    expect((await db.items.toArray()).every((i) => i.id === permalinkId(i.url as string))).toBe(
      true,
    );
  }, 20_000);

  it('merges two posts that end up under one key', async () => {
    await db.items.bulkAdd([
      item('i_a', undefined, { createdAt: 1, tags: ['x'] }),
      item('i_b', undefined, { createdAt: 2, tags: ['y'], state: 'later' }),
    ]);
    await db.contents.bulkAdd(
      ['i_a', 'i_b'].map((id) => ({
        key: `${HOST}:${id}`,
        url: 'u',
        title: id,
        html: '',
        text: id,
        fetchedAt: 1,
      })),
    );
    const to = `${HOST}:i_c`;
    const moves = ['i_a', 'i_b'].map((id) => ({ from: `${HOST}:${id}`, to, id: 'i_c' }));
    expect(await moveItems(moves)).toBe(2);
    expect(await db.items.toArray()).toEqual([
      expect.objectContaining({ key: to, state: 'later', tags: ['x', 'y'], createdAt: 1 }),
    ]);
    expect((await db.contents.toArray()).map((c) => c.text)).toEqual(['i_a']);
  });
});

describe('backups and the id format', () => {
  it('a data backup from before fits an upgraded library, and the other way round', async () => {
    await oldLibrary();
    const old = parseBackup(JSON.stringify(await createBackup('data')));
    await upgrade();
    const fresh = parseBackup(JSON.stringify(await createBackup('data')));
    const keys = async () => ((await db.items.toCollection().primaryKeys()) as string[]).sort();
    const upgraded = await keys();
    // Into the upgraded library: the same posts, none twice.
    await applyBackup(old);
    expect(await keys()).toEqual(upgraded);
    // Into an empty (long) one.
    await Promise.all(db.tables.map((t) => t.clear()));
    await applyBackup(old);
    expect(await keys()).toEqual(upgraded);
    expect(await isKept(`${HOST}:${longId(9)}`)).toBe(true);
    // A backup with long ids into a library that wasn't upgraded.
    await Promise.all(db.tables.map((t) => t.clear()));
    await oldLibrary();
    const short = await keys();
    await applyBackup(fresh);
    expect(await keys()).toEqual(short);
    expect(await readIdFormat()).toBe('short');
    expect(upgraded.map(shortKey).sort()).toEqual(short);
  });

  it('the snapshot from before undoes the upgrade, which is then offered again', async () => {
    await oldLibrary();
    await idFormat();
    const before = await everything();
    await upgrade();
    const [snap] = await listSnapshots();
    expect(snap?.reason).toBe('before-upgrade');
    await restoreBackup(await getSnapshot(snap?.id as string), 2000);
    const { thumbs, aiJobs, ...now } = await everything();
    const { thumbs: _, aiJobs: __, ...then } = before;
    expect(now).toEqual(then);
    expect(latest && (await upgradeStatus(latest))).toEqual({ state: 'available' });
    expect(await upgrade()).toMatch(/^2 posts upgraded/);
  });

  it('a snapshot from before 10.0 has no format, and its posts say which it is', async () => {
    await oldLibrary();
    const { meta: _, ...tables } = (await createBackup('full')).tables;
    const old = { ...(await createBackup('full')), dbVersion: 11, tables };
    await upgrade();
    await applyBackup(parseBackup(JSON.stringify(old)));
    expect(await readIdFormat()).toBe('short');
  });

  it('a full reset starts a new library, with long ids', async () => {
    await oldLibrary();
    await idFormat();
    await factoryReset('settings');
    expect(await readIdFormat()).toBe('short');
    await factoryReset('all');
    expect(await readIdFormat()).toBe('long');
    expect(latest && (await upgradeStatus(latest))).toEqual({ state: 'not-needed' });
  });
});
