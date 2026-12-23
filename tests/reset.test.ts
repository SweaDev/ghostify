import { fakeBrowser } from 'wxt/testing/fake-browser';
import { storage } from 'wxt/utils/storage';
import { DEFAULT_SITES } from '@/src/sites/defaults';
import type { Site } from '@/src/sites/model';
import { SETTINGS_KEYS } from '@/src/store/backup';
import { db } from '@/src/store/db';
import { ghostify, setState } from '@/src/store/items';
import { factoryReset } from '@/src/store/reset';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/src/store/settings';
import {
  deleteSnapshot,
  getSnapshot,
  listSnapshots,
  restoreBackup,
  takeSnapshot,
} from '@/src/store/snapshots';
import { newTab } from '@/src/store/tabs';

const draft = (id: string) => ({
  id,
  host: 'dev.to',
  siteId: 'devto',
  view: 'loggedOut' as const,
  title: `Post ${id}`,
  excerpt: '',
  url: `https://dev.to/x/${id}`,
});

/** A customised install: a tab of its own with an item, keys, AI data, preferences, a model. */
async function customise() {
  const { tabs, id } = newTab(DEFAULT_SETTINGS.tabs, 'Recipes');
  await saveSettings({ ...DEFAULT_SETTINGS, tabs, page: { captureOffline: true } });
  await ghostify(draft('a'), 1);
  await setState('dev.to:a', id);
  await db.kept.add({ key: 'dev.to:k', at: 1 });
  await db.contents.add({ key: 'dev.to:a', url: '', title: '', html: '', text: '', fetchedAt: 1 });
  await db.secrets.add({ id: 'openai', value: 'sk' });
  await storage.setItem('local:sites', [{ ...DEFAULT_SITES[0], enabled: false }]);
  await storage.setItem('local:showHidden', true);
  await storage.setItem('local:grabDock', { mode: 'window' });
  await storage.setItem('local:grabAdvanced', { link: true });
  await storage.setItem('local:browserModels', { m: { at: 1 } });
  return id;
}

async function expectDefaults() {
  for (const k of SETTINGS_KEYS.filter((k) => k !== 'local:sites'))
    expect(await storage.getItem(k)).toBeNull();
  expect(await getSettings()).toEqual(DEFAULT_SETTINGS);
  const sites = (await storage.getItem<Site[]>('local:sites')) ?? [];
  expect(sites.map((s) => [s.id, s.enabled])).toEqual(DEFAULT_SITES.map((s) => [s.id, s.enabled]));
  expect(await db.secrets.count()).toBe(0);
  expect(await storage.getItem('local:browserModels')).toEqual({ m: { at: 1 } });
}

beforeEach(async () => {
  vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '7.0.0' } as never);
  await Promise.all(db.tables.map((t) => t.clear()));
  for (const s of await listSnapshots()) await deleteSnapshot(s.id);
});

describe('factoryReset', () => {
  it('preferences only: looks and layout reset; sites, AI, keys, items and tabs stay', async () => {
    const tab = await customise();
    await saveSettings({
      ...(await getSettings()),
      ai: { ...DEFAULT_SETTINGS.ai, enabled: true },
      ui: {
        ...DEFAULT_SETTINGS.ui,
        theme: 'dark',
        feedLabelStyles: { 'devto|home-feed-1': DEFAULT_SETTINGS.ui.labelStyle },
        feedVeilStyles: {
          'devto|home-feed-1': { ...DEFAULT_SETTINGS.ui.veilStyle, mode: 'deep' },
        },
      },
    });
    const { actions } = await getSettings();
    await saveSettings({
      ...(await getSettings()),
      actions: { ...actions, feedTrays: { 'devto|home-feed-1': ['later'] } },
    });
    await storage.setItem('local:aiPaused', true);
    await factoryReset('preferences', 10);
    const s = await getSettings();
    expect(s.actions.feedTrays).toEqual({});
    expect(s.ui).toEqual(DEFAULT_SETTINGS.ui);
    expect(s.page).toEqual(DEFAULT_SETTINGS.page);
    expect(s.ai.enabled).toBe(true);
    expect(s.tabs.list.map((t) => t.id)).toContain(tab);
    expect(await storage.getItem('local:showHidden')).toBeNull();
    expect(await storage.getItem('local:grabDock')).toBeNull();
    expect(await storage.getItem('local:grabAdvanced')).toBeNull();
    expect(await storage.getItem('local:aiPaused')).toBe(true);
    expect((await storage.getItem<Site[]>('local:sites'))?.[0]?.enabled).toBe(false);
    expect(await db.secrets.count()).toBe(1);
    expect(await db.items.get('dev.to:a')).toMatchObject({ state: tab });
    expect((await listSnapshots())[0]).toMatchObject({ reason: 'before-reset' });
  });

  it('settings only: sites, settings, preferences and keys go; items and AI data stay', async () => {
    await customise();
    await factoryReset('settings', 10);
    await expectDefaults();
    expect(await db.items.get('dev.to:a')).toMatchObject({ state: 'ghost' });
    expect(await db.kept.count()).toBe(1);
    expect(await db.contents.count()).toBe(1);
  });

  it('settings and data: every main-database table is emptied too', async () => {
    await customise();
    await factoryReset('all', 10);
    await expectDefaults();
    for (const t of db.tables) expect(await t.count()).toBe(0);
  });

  it('takes a snapshot first that undoes it (API keys aside), and keeps the others', async () => {
    const tab = await customise();
    await takeSnapshot('manual', 5);
    await factoryReset('all', 10);
    const [undo, manual] = await listSnapshots();
    expect(undo).toMatchObject({ reason: 'before-reset', createdAt: 10 });
    expect(manual).toMatchObject({ reason: 'manual' });

    await restoreBackup(await getSnapshot(undo?.id ?? ''), 20);
    expect(await db.items.get('dev.to:a')).toMatchObject({ state: tab });
    expect(await db.contents.count()).toBe(1);
    expect((await getSettings()).page.captureOffline).toBe(true);
    expect(await storage.getItem('local:showHidden')).toBe(true);
    expect(await db.secrets.count()).toBe(0);
  });
});
