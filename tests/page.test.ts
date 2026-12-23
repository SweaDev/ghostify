import { browser } from 'wxt/browser';
import type { ActionServices } from '@/src/actions/define';
import { guard } from '@/src/background/guard';
import { handlers } from '@/src/background/handlers';
import { savePage } from '@/src/background/page';
import { db, type GhostDraft } from '@/src/store/db';
import { BUTTON } from '@/src/store/glyph';
import { getItem } from '@/src/store/items';
import { itemKey } from '@/src/store/keys';
import { DEFAULT_SETTINGS } from '@/src/store/settings';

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

const services: ActionServices = {
  enrich: async () => {},
  embed: async () => {},
  copy: async () => {},
};
const save = (req: Parameters<typeof savePage>[0], settings = DEFAULT_SETTINGS) =>
  savePage(req, settings, services, NOW);

beforeEach(async () => {
  await db.items.clear();
  await db.contents.clear();
});

describe('savePage', () => {
  it('stores a new page and runs the action on it, also without a site', async () => {
    const r = await save({ draft: page, keys: ['blog.test:p1'], actionId: 'bookmark-hide' });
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

  it('runs it on a stored item instead (a feed item or an earlier save)', async () => {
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
    const r = await save({ draft: page, keys: ['blog.test:p1', feedKey], actionId: 'later' });
    expect(r.created).toBe(false);
    expect(r.item).toMatchObject({ key: feedKey, state: 'later', siteId: 'blog' });
    expect(r.item?.pin).toBeUndefined();
    expect(await getItem('blog.test:p1')).toBeUndefined();
  });

  it('snoozes to a picked time only in the future, and stores nothing when it can not', async () => {
    const req = { draft: page, keys: ['blog.test:p1'], actionId: 'snooze' };
    await expect(save({ ...req, snoozeUntil: NOW })).rejects.toThrow('future');
    expect(await db.items.count()).toBe(0);
    const r = await save({ ...req, snoozeUntil: NOW + 60_000 });
    expect(r.item).toMatchObject({ state: 'snoozed', snoozeUntil: NOW + 60_000 });
  });

  it('refuses an unknown or turned-off action, storing nothing', async () => {
    const off = {
      ...DEFAULT_SETTINGS,
      actions: {
        ...DEFAULT_SETTINGS.actions,
        list: DEFAULT_SETTINGS.actions.list.map((a) =>
          a.id === 'later' ? { ...a, enabled: false } : a,
        ),
      },
    };
    const req = { draft: page, keys: ['blog.test:p1'] };
    await expect(save({ ...req, actionId: 'nope' })).rejects.toThrow('Unknown action');
    await expect(save({ ...req, actionId: 'later' }, off)).rejects.toThrow('Unknown action');
    expect(await db.items.count()).toBe(0);
  });

  it('runs a custom action, skipping steps that open the page', async () => {
    const create = vi.spyOn(browser.tabs, 'create').mockResolvedValue({} as never);
    const mine = {
      id: 'custom-1',
      label: 'Read now',
      enabled: true,
      glyph: BUTTON,
      steps: [
        { atomic: 'add-to-tab', params: { tab: 'viewed' }, wait: true },
        { atomic: 'open-tab', wait: true },
      ],
    };
    const settings = {
      ...DEFAULT_SETTINGS,
      actions: { ...DEFAULT_SETTINGS.actions, list: [...DEFAULT_SETTINGS.actions.list, mine] },
    };
    const r = await save({ draft: page, keys: ['blog.test:p1'], actionId: 'custom-1' }, settings);
    expect(r.item).toMatchObject({ state: 'viewed', pin: 'custom-1' });
    expect(create).not.toHaveBeenCalled();
    create.mockRestore();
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
    await save({ draft: page, keys: ['blog.test:p1'], actionId: 'later', article });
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
      actionId: 'ghostify',
    };
    const ext = 'chrome-extension://id/';
    const clean = guard('savePage', data as never, { url: `${ext}popup.html` }, ext);
    expect(clean.draft.url).toBeUndefined();
    expect(clean.keys).toEqual(['blog.test:p1']);
    expect(() =>
      guard('savePage', data as never, { url: 'https://blog.test/canoe', tab: { id: 1 } }, ext),
    ).toThrow('not allowed');
    expect(() =>
      guard('savePage', { ...data, actionId: 7 } as never, { url: `${ext}popup.html` }, ext),
    ).toThrow('bad action');
    expect(() =>
      guard(
        'savePage',
        { ...data, snoozeUntil: 'soon' } as never,
        { url: `${ext}popup.html` },
        ext,
      ),
    ).toThrow('bad snooze end');
    const r = await handlers.savePage(clean);
    expect(r.item?.state).toBe('ghost');
  });
});
