import { fakeBrowser } from 'wxt/testing/fake-browser';
import { handlers, registerHandlers } from '@/src/background/handlers';
import { sendMessage } from '@/src/messaging';
import { db } from '@/src/store/db';
import { saveSettings, withDefaults } from '@/src/store/settings';

const draft = {
  id: 'a',
  host: 'dev.to',
  siteId: 'devto',
  view: 'loggedOut' as const,
  title: 'A',
  excerpt: 'a',
};

beforeEach(async () => {
  await db.items.clear();
  await db.kept.clear();
});

describe('background handlers', () => {
  it('ghostify → isGhosted → setState → listItems → unghost', async () => {
    const item = await handlers.ghostify(draft);
    expect(item.state).toBe('ghost');
    expect(await handlers.isGhosted({ host: 'dev.to', ids: ['a', 'b'] })).toEqual({
      hidden: ['a'],
      pins: {},
      states: { a: 'ghost' },
    });
    expect((await handlers.setState({ key: item.key, state: 'later' })).state).toBe('later');
    expect((await handlers.listItems({ state: 'later' })).map((i) => i.key)).toEqual([item.key]);
    await handlers.unghost({ key: item.key });
    expect((await handlers.isGhosted({ host: 'dev.to', ids: ['a'] })).hidden).toEqual([]);
  });

  it('runs actions from feeds and pages, with Undo', async () => {
    const r = await handlers.act({ draft, actionId: 'bookmark-only' });
    expect(r).toMatchObject({ created: true, item: { state: 'bookmark', pin: 'bookmark-only' } });
    expect(await handlers.isGhosted({ host: 'dev.to', ids: ['a'] })).toEqual({
      hidden: [],
      pins: { a: 'bookmark-only' },
      states: {},
    });
    const later = await handlers.runAction({ key: r.key, actionId: 'later' });
    expect(later.item).toMatchObject({ state: 'later' });
    expect(later.item?.pin).toBeUndefined();
    expect(await handlers.undoAction({ key: r.key })).toBe(true);
    expect(await db.items.get(r.key)).toMatchObject({ state: 'bookmark', pin: 'bookmark-only' });
  });

  it('from a web page, only Ghostify, tray actions and the pinned action run', async () => {
    const { saveSettings, getSettings } = await import('@/src/store/settings');
    const s = await getSettings();
    await saveSettings({ ...s, actions: { ...s.actions, siteTrays: { devto: ['later'] } } });
    await expect(
      handlers.act({ draft, actionId: 'bookmark-only', fromPage: true }),
    ).rejects.toThrow(/not offered/);
    // One in the tray of a feed of the site runs too; the same feed name on another site doesn't.
    const feedTrays = { 'devto|home-feed-1': ['bookmark-hide'], 'other|home-feed-1': ['view'] };
    await saveSettings({
      ...s,
      actions: { ...s.actions, siteTrays: { devto: ['later'] }, feedTrays },
    });
    await expect(handlers.act({ draft, actionId: 'view', fromPage: true })).rejects.toThrow(
      /not offered/,
    );
    await handlers.act({ draft, actionId: 'bookmark-hide', fromPage: true });
    await handlers.act({ draft, actionId: 'later', fromPage: true });
    await db.items.update('dev.to:a', { pin: 'snooze' });
    await expect(
      handlers.act({ draft, actionId: 'snooze', fromPage: true }),
    ).resolves.toBeDefined();
    await saveSettings(s);
  });

  it('auto rules run Ghostify, skip rescued items and leave known ones alone', async () => {
    const auto = { ruleId: 'r', criteria: 'c', confidence: 1 };
    const item = await handlers.autoGhostify({ ...draft, auto });
    expect(item).toMatchObject({ state: 'ghost', auto });
    expect(item?.index).toBeUndefined();
    await db.items.update('dev.to:a', { state: 'bookmark' });
    expect((await handlers.autoGhostify({ ...draft, auto }))?.state).toBe('bookmark');
    await db.items.clear();
    await db.kept.put({ key: 'dev.to:a', at: 1 });
    expect(await handlers.autoGhostify({ ...draft, auto })).toBeNull();
  });

  it('enrich says why it could not summarize', async () => {
    await saveSettings(withDefaults({ ai: { ...withDefaults({}).ai, enabled: true } }));
    const item = await handlers.ghostify(draft);
    await expect(handlers.enrich({ key: item.key })).rejects.toThrow(/download/i);
    await saveSettings(withDefaults({}));
  });

  it('refuses a Grab window for an ended session', async () => {
    await expect(handlers.openGrabWindow({ token: 'stale', tabId: 7 })).rejects.toThrow(/ended/);
    await expect(handlers.openGrabWindow({ token: 'x' })).rejects.toThrow(/tab/);
  });

  it('opens the dashboard in a new tab', async () => {
    await handlers.openDashboard(undefined);
    const tabs = await fakeBrowser.tabs.query({});
    expect(tabs.at(-1)?.url).toMatch(/dashboard\.html$/);
  });

  it('answers messages once registered', async () => {
    registerHandlers();
    await sendMessage('ghostify', draft);
    expect((await sendMessage('isGhosted', { host: 'dev.to', ids: ['a'] })).hidden).toEqual(['a']);
  });
});
