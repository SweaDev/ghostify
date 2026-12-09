import { browser } from 'wxt/browser';
import type { ActionServices } from '@/src/actions/define';
import { runAction, undoAction, undoCount, unghostItem } from '@/src/actions/run';
import { normalizeActions } from '@/src/store/actions';
import { db, type GhostDraft } from '@/src/store/db';
import { BUTTON } from '@/src/store/glyph';
import { DEFAULT_SETTINGS, type Settings } from '@/src/store/settings';

const draft: GhostDraft = {
  id: 'a',
  host: 'dev.to',
  siteId: 'devto',
  view: 'loggedOut',
  title: 'A',
  excerpt: '',
};
const KEY = 'dev.to:a';

const settings = (ai = false, extra: Partial<Settings['actions']> = {}): Settings => ({
  ...DEFAULT_SETTINGS,
  ai: { ...DEFAULT_SETTINGS.ai, enabled: ai },
  actions: normalizeActions({ ...DEFAULT_SETTINGS.actions, ...extra }),
});

const services = (): ActionServices & { calls: string[] } => {
  const calls: string[] = [];
  return {
    calls,
    enrich: vi.fn(async (k) => void calls.push(`enrich ${k}`)),
    embed: vi.fn(async (k) => void calls.push(`embed ${k}`)),
    copy: vi.fn(async (t) => void calls.push(`copy ${t}`)),
  };
};

beforeEach(() => db.items.clear());

describe('action runner', () => {
  it('Ghostify hides the item in Ghostified with no AI work', async () => {
    const sv = services();
    const r = await runAction({
      draft,
      actionId: 'ghostify',
      settings: settings(true),
      services: sv,
    });
    expect(r).toMatchObject({ key: KEY, created: true, item: { state: 'ghost' } });
    expect(r.item?.pin).toBeUndefined();
    expect(r.item?.index).toBeUndefined();
    expect(sv.calls).toEqual([]);
  });

  it('Bookmark + Hide stores, indexes and summarizes', async () => {
    const sv = services();
    const r = await runAction({
      draft,
      actionId: 'bookmark-hide',
      settings: settings(true),
      services: sv,
    });
    expect(r.item).toMatchObject({ state: 'bookmark' });
    await vi.waitFor(() => expect(sv.calls.sort()).toEqual([`embed ${KEY}`, `enrich ${KEY}`]));
    expect((await db.items.get(KEY))?.index).toBe(1);
  });

  it('Bookmark Only pins its button and toggles off when run again', async () => {
    const s = settings();
    const r = await runAction({
      draft,
      actionId: 'bookmark-only',
      settings: s,
      services: services(),
    });
    expect(r.item).toMatchObject({ state: 'bookmark', pin: 'bookmark-only' });
    const again = await runAction({
      draft,
      actionId: 'bookmark-only',
      settings: s,
      services: services(),
    });
    expect(again).toEqual({ key: KEY, item: null, created: false });
    expect(await db.items.get(KEY)).toBeUndefined();
  });

  it('a hiding action on a pinned item hides it', async () => {
    const s = settings();
    await runAction({ draft, actionId: 'bookmark-only', settings: s, services: services() });
    const r = await runAction({
      key: KEY,
      actionId: 'snooze',
      settings: s,
      services: services(),
      now: 0,
    });
    expect(r.item).toMatchObject({ state: 'snoozed', snoozeUntil: 3 * 86_400_000 });
    expect(r.item?.pin).toBeUndefined();
  });

  it('awaits steps in order and starts background ones without waiting', async () => {
    const order: string[] = [];
    let release!: () => void;
    const sv: ActionServices = {
      enrich: () =>
        new Promise<void>((r) => {
          release = () => {
            order.push('enrich');
            r();
          };
        }),
      embed: async () => void order.push('embed'),
      copy: async () => {},
    };
    const s = settings(true, {
      list: [
        {
          id: 'mine',
          label: 'Mine',
          enabled: true,
          glyph: BUTTON,
          steps: [
            { atomic: 'ai-summarize', wait: false },
            { atomic: 'nope', wait: true },
            { atomic: 'ai-index', wait: true },
            { atomic: 'add-to-tab', params: { tab: 'later' }, wait: true },
          ],
        },
      ],
    });
    const r = await runAction({ draft, actionId: 'mine', settings: s, services: sv });
    expect(order).toEqual(['embed']);
    expect(r.item).toMatchObject({ state: 'later', order: 1, index: 1, pin: 'mine' });
    release();
    expect(order).toEqual(['embed', 'enrich']);
  });

  it('refuses unknown or turned-off actions and unknown items', async () => {
    const off = settings(false, {
      list: DEFAULT_SETTINGS.actions.list.map((a) =>
        a.id === 'later' ? { ...a, enabled: false } : a,
      ),
    });
    const sv = services();
    await expect(
      runAction({ draft, actionId: 'x', settings: off, services: sv }),
    ).rejects.toThrow();
    await expect(
      runAction({ draft, actionId: 'later', settings: off, services: sv }),
    ).rejects.toThrow();
    await expect(
      runAction({ key: 'dev.to:z', actionId: 'ghostify', settings: off, services: sv }),
    ).rejects.toThrow(/Unknown item/);
  });

  it('undoes within a minute: removes a new item or restores the old one', async () => {
    const s = settings();
    await runAction({ draft, actionId: 'ghostify', settings: s, services: services(), now: 0 });
    expect(await undoAction(KEY, 1000)).toBe(true);
    expect(await db.items.get(KEY)).toBeUndefined();

    await runAction({
      draft,
      actionId: 'bookmark-only',
      settings: s,
      services: services(),
      now: 0,
    });
    await runAction({ key: KEY, actionId: 'later', settings: s, services: services(), now: 0 });
    expect(await undoAction(KEY, 1000)).toBe(true);
    expect(await db.items.get(KEY)).toMatchObject({ state: 'bookmark', pin: 'bookmark-only' });
    expect(await undoAction(KEY, 1000)).toBe(false); // once

    await runAction({ key: KEY, actionId: 'later', settings: s, services: services(), now: 0 });
    expect(await undoAction(KEY, 61_000)).toBe(false);
  });

  it('unghosts with an undo that puts the item back as it was', async () => {
    const s = settings();
    await runAction({ draft, actionId: 'snooze', settings: s, services: services(), now: 0 });
    const before = await db.items.get(KEY);
    await unghostItem(KEY, 0);
    expect(await db.items.get(KEY)).toBeUndefined();
    expect(await undoAction(KEY, 1000)).toBe(true);
    expect(await db.items.get(KEY)).toMatchObject({
      state: 'snoozed',
      snoozeUntil: before?.snoozeUntil,
    });
    // Unknown items: nothing to undo.
    await unghostItem('dev.to:none', 0);
    expect(await undoAction('dev.to:none', 1000)).toBe(false);
  });

  it('View hides the item in Viewed and opens it next to the origin tab', async () => {
    const create = vi.spyOn(browser.tabs, 'create').mockResolvedValue({} as never);
    const r = await runAction({
      draft: { ...draft, url: 'https://dev.to/a' },
      actionId: 'view',
      settings: settings(),
      services: services(),
      tabId: 5,
    });
    expect(r.item).toMatchObject({ state: 'viewed' });
    expect(r.item?.pin).toBeUndefined();
    expect(create).toHaveBeenCalledWith({ url: 'https://dev.to/a', active: true, openerTabId: 5 });
    create.mockRestore();
  });

  it('skips steps that open the item for the page already open', async () => {
    const create = vi.spyOn(browser.tabs, 'create').mockResolvedValue({} as never);
    const r = await runAction({
      draft: { ...draft, url: 'https://dev.to/a' },
      actionId: 'view',
      settings: settings(),
      services: services(),
      openPage: true,
    });
    expect(r.item).toMatchObject({ state: 'viewed' });
    expect(create).not.toHaveBeenCalled();
    create.mockRestore();
  });
  it('drops undos too old to run', async () => {
    const s = settings();
    // Later than every undo the other tests left.
    const t = Date.now() + 600_000;
    for (const [id, now] of [
      ['u1', t],
      ['u2', t + 1_000],
      ['u3', t + 120_000],
    ] as const)
      await runAction({
        draft: { ...draft, id },
        actionId: 'ghostify',
        settings: s,
        services: services(),
        now,
      });
    expect(undoCount()).toBe(1);
  });
});
