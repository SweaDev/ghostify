import { guard } from '@/src/background/guard';
import { handlers } from '@/src/background/handlers';
import { savePage } from '@/src/background/page';
import { db, type GhostDraft } from '@/src/store/db';
import { getItem, itemKey } from '@/src/store/items';

const NOW = 1_000_000;

const page: GhostDraft = {
  id: 'p1',
  host: 'blog.test',
  siteId: '',
  view: 'any',
  title: 'Building a cedar canoe',
  excerpt: 'Three winters',
  url: 'https://blog.test/canoe',
  page: 'page',
  siteName: 'The Workshop Blog',
};

const article = { title: 'Canoe', html: '<p>Cedar</p>', text: 'Cedar' };

beforeEach(async () => {
  await db.items.clear();
  await db.contents.clear();
});

describe('savePage', () => {
  it('stores a new page in the asked list, also without a site', async () => {
    const r = await savePage({ draft: page, keys: ['blog.test:p1'], state: 'bookmark' }, NOW);
    expect(r.created).toBe(true);
    expect(r.item).toMatchObject({
      key: 'blog.test:p1',
      siteId: '',
      state: 'bookmark',
      page: 'page',
      siteName: 'The Workshop Blog',
    });
    expect(await db.contents.get('blog.test:p1')).toBeUndefined();
  });

  it('moves a stored item instead (a feed item or an earlier save)', async () => {
    const feedKey = itemKey('blog.test', 'feed-id');
    await db.items.add({
      ...page,
      id: 'feed-id',
      key: feedKey,
      siteId: 'blog',
      page: undefined,
      state: 'ghost',
      pin: 'bookmark-only',
      createdAt: 1,
      updatedAt: 1,
    });
    const r = await savePage({ draft: page, keys: ['blog.test:p1', feedKey], state: 'later' }, NOW);
    expect(r.created).toBe(false);
    expect(r.item).toMatchObject({ key: feedKey, state: 'later', siteId: 'blog' });
    expect(r.item.pin).toBeUndefined();
    expect(await getItem('blog.test:p1')).toBeUndefined();
  });

  it('snoozes only into the future, and stores nothing when it can not', async () => {
    await expect(
      savePage({ draft: page, keys: ['blog.test:p1'], state: 'snoozed', snoozeUntil: NOW }, NOW),
    ).rejects.toThrow('future');
    expect(await db.items.count()).toBe(0);
    const r = await savePage(
      { draft: page, keys: ['blog.test:p1'], state: 'snoozed', snoozeUntil: NOW + 60_000 },
      NOW,
    );
    expect(r.item).toMatchObject({ state: 'snoozed', snoozeUntil: NOW + 60_000 });
  });

  it('keeps the offline copy only when one is given, with AI notes made before', async () => {
    await db.contents.put({
      key: 'blog.test:p1',
      url: 'https://blog.test/canoe',
      title: 'Old',
      html: '',
      text: '',
      fetchedAt: 1,
      digest: 'Kept',
    });
    await savePage({ draft: page, keys: ['blog.test:p1'], state: 'later', article }, NOW);
    expect(await db.contents.get('blog.test:p1')).toEqual({
      key: 'blog.test:p1',
      url: 'https://blog.test/canoe',
      ...article,
      fetchedAt: NOW,
      digest: 'Kept',
    });
  });

  it('is open to extension pages only, with a cleaned draft', async () => {
    const data = {
      draft: { ...page, url: 'javascript:x' },
      keys: ['blog.test:p1', 7],
      state: 'ghost',
    };
    const ext = 'chrome-extension://id/';
    const clean = guard('savePage', data as never, { url: `${ext}popup.html` }, ext);
    expect(clean.draft.url).toBeUndefined();
    expect(clean.keys).toEqual(['blog.test:p1']);
    expect(() =>
      guard('savePage', data as never, { url: 'https://blog.test/canoe', tab: { id: 1 } }, ext),
    ).toThrow('not allowed');
    const item = await handlers.savePage(clean);
    expect(item.state).toBe('ghost');
  });
});
