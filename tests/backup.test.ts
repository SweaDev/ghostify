import { fakeBrowser } from 'wxt/testing/fake-browser';
import { storage } from 'wxt/utils/storage';
import { DEFAULT_SITES } from '@/src/sites/defaults';
import type { Site } from '@/src/sites/model';
import { applyBackup, createBackup, parseBackup, SETTINGS_KEYS } from '@/src/store/backup';
import { db } from '@/src/store/db';
import { ghostify, setState } from '@/src/store/items';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/src/store/settings';
import { getHiddenView } from '@/src/store/show-hidden';
import {
  deleteSnapshot,
  getSnapshot,
  listSnapshots,
  MAX_AUTO_SNAPSHOTS,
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

beforeEach(async () => {
  vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '1.8.0' } as never);
  await Promise.all(db.tables.map((t) => t.clear()));
  for (const s of await listSnapshots()) await deleteSnapshot(s.id);
});

describe('backups', () => {
  it('data backups hold only items and kept, and merge newer rows on restore', async () => {
    await ghostify(draft('a'), 1);
    await db.kept.add({ key: 'dev.to:k', at: 1 });
    await db.embeddings.add({ key: 'dev.to:a', model: 'm', dim: 1, vector: [1] });
    await db.secrets.add({ id: 'openai', value: 'sk' });
    const b = parseBackup(JSON.stringify(await createBackup('data', 5)));
    expect(Object.keys(b.tables).sort()).toEqual(['items', 'kept']);
    expect(b.storage).toBeUndefined();

    await db.items.update('dev.to:a', { title: 'Mine', updatedAt: 9 });
    await ghostify(draft('c'), 2);
    const [a] = (b.tables.items ?? []) as object[];
    const c = await db.items.get('dev.to:c');
    await applyBackup({
      ...b,
      tables: {
        ...b.tables,
        items: [a, { ...c, title: 'Old', updatedAt: 1 }, { ...a, key: 'dev.to:b', id: 'b' }],
      },
    });
    expect((await db.items.get('dev.to:a'))?.title).toBe('Mine');
    expect((await db.items.get('dev.to:c'))?.title).toBe('Post c');
    expect(await db.items.get('dev.to:b')).toBeDefined();
    expect(await db.secrets.get('openai')).toBeDefined();
  });

  it('a full restore drops thumbnails of items it removed', async () => {
    const a = await ghostify(draft('a'), 1);
    const b = await createBackup('full', 5);
    const c = await ghostify(draft('c'), 2);
    const thumb = (key: string) => ({
      key,
      data: new ArrayBuffer(1),
      type: 'image/webp',
      width: 1,
      height: 1,
      src: '',
      at: 0,
    });
    await db.thumbs.bulkPut([thumb(a.key), thumb(c.key)]);
    await applyBackup(b);
    expect(await db.thumbs.toCollection().primaryKeys()).toEqual([a.key]);
  });

  it('maps items of a pre-v4 backup to v4 states', async () => {
    await ghostify(draft('a'), 1);
    const b = await createBackup('data', 5);
    const [a] = (b.tables.items ?? []) as object[];
    await db.items.clear();
    await applyBackup({ ...b, dbVersion: 10, tables: { ...b.tables, items: [a] } });
    expect(await db.items.get('dev.to:a')).toMatchObject({ state: 'bookmark', index: 1 });
    await db.items.clear();
    await applyBackup({ ...b, tables: { ...b.tables, items: [a] } });
    expect(await db.items.get('dev.to:a')).toMatchObject({ state: 'ghost' });
  });

  it('full backups replace every table but secrets, plus sites, settings and preferences', async () => {
    await ghostify(draft('a'), 1);
    await db.secrets.add({ id: 'openai', value: 'sk' });
    await storage.setItem('local:settings', { ui: { semantic: true } });
    await storage.setItem('local:showHidden', true);
    const b = await createBackup('full', 5);
    expect(b.tables.secrets).toBeUndefined();
    expect(b.tables.thumbs).toBeUndefined();
    expect(b.tables.items).toHaveLength(1);
    expect(Object.keys(b.storage ?? {})).toEqual([...SETTINGS_KEYS]);
    expect(b.storage?.['local:settings']).toEqual({ ui: { semantic: true } });

    await ghostify(draft('b'), 2);
    await storage.setItem('local:settings', { ui: { semantic: false } });
    await storage.setItem('local:aiPaused', true);
    await applyBackup(b);
    expect((await db.items.toArray()).map((i) => i.id)).toEqual(['a']);
    expect(await storage.getItem('local:settings')).toEqual({ ui: { semantic: true } });
    expect(await storage.getItem('local:showHidden')).toBe(true);
    expect(await storage.getItem('local:aiPaused')).toBeNull();
    expect((await storage.getItem<Site[]>('local:sites'))?.map((s) => s.id)).toEqual(
      DEFAULT_SITES.map((s) => s.id),
    );
    expect(await db.secrets.get('openai')).toBeDefined();
  });

  it('settings backups hold sites, settings and preferences, and leave items and keys', async () => {
    await ghostify(draft('a'), 1);
    await db.secrets.add({ id: 'openai', value: 'sk' });
    await storage.setItem('local:settings', { ui: { semantic: true } });
    await storage.setItem('local:grabDock', { mode: 'window' });
    await storage.setItem('local:grabAdvanced', { link: true });
    const b = parseBackup(JSON.stringify(await createBackup('settings', 5)));
    expect(b).toMatchObject({ kind: 'settings', tables: {} });
    expect(b.storage?.['local:grabDock']).toEqual({ mode: 'window' });
    expect(JSON.stringify(b)).not.toContain('sk');

    await ghostify(draft('b'), 2);
    await storage.setItem('local:settings', { ui: { semantic: false } });
    await storage.removeItem('local:grabDock');
    await storage.removeItem('local:grabAdvanced');
    await storage.setItem('local:showHidden', true);
    await restoreBackup(b, 10);
    expect(await storage.getItem('local:grabAdvanced')).toEqual({ link: true });
    expect(await storage.getItem('local:settings')).toEqual({ ui: { semantic: true } });
    expect(await storage.getItem('local:grabDock')).toEqual({ mode: 'window' });
    expect(await storage.getItem('local:showHidden')).toBeNull();
    expect(await db.items.count()).toBe(2);
    expect(await db.secrets.get('openai')).toBeDefined();
  });

  it('preferences backups hold only preferences, and restore only them', async () => {
    await db.secrets.add({ id: 'openai', value: 'sk' });
    await storage.setItem('local:sites', [{ ...DEFAULT_SITES[0], enabled: false }]);
    await saveSettings({
      ...DEFAULT_SETTINGS,
      ai: { ...DEFAULT_SETTINGS.ai, enabled: true },
      ui: { ...DEFAULT_SETTINGS.ui, theme: 'dark' },
    });
    await storage.setItem('local:showHidden', 'shown');
    await storage.setItem('local:aiPaused', true);
    const b = parseBackup(JSON.stringify(await createBackup('preferences', 5)));
    expect(b).toMatchObject({ kind: 'preferences', tables: {} });
    expect(Object.keys(b.storage ?? {})).toEqual([
      'local:grabDock',
      'local:grabAdvanced',
      'local:showHidden',
    ]);
    expect(b.preferences?.ui.theme).toBe('dark');
    expect(b.preferences).not.toHaveProperty('ai');
    expect(JSON.stringify(b)).not.toContain('sk');

    await saveSettings(DEFAULT_SETTINGS);
    await storage.removeItem('local:showHidden');
    await storage.removeItem('local:sites');
    await restoreBackup(b, 10);
    const s = await getSettings();
    expect(s.ui.theme).toBe('dark');
    expect(s.ai.enabled).toBe(false);
    expect(await getHiddenView()).toBe('shown');
    expect(await storage.getItem('local:sites')).toBeNull();
    expect(() => parseBackup({ ...b, preferences: undefined })).toThrow('no preferences');
  });

  it('restores bring built-in sites up to date and keep preferences an older backup lacks', async () => {
    await ghostify(draft('a'), 1);
    const [devto] = DEFAULT_SITES;
    const stale = { ...devto, profiles: [], shippedPages: [] } as unknown as Site;
    const b = await createBackup('full', 5);
    const old = { ...b, storage: { 'local:sites': [stale], 'local:settings': null } };
    await storage.setItem('local:showHidden', true);
    await applyBackup(old);
    const [site] = (await storage.getItem<Site[]>('local:sites')) ?? [];
    expect(site?.profiles).toHaveLength(devto?.profiles.length ?? -1);
    expect(await storage.getItem('local:showHidden')).toBe(true);
  });

  it("restores an older backup's Show hidden as Blurred", async () => {
    const b = await createBackup('settings', 5);
    await applyBackup({ ...b, storage: { ...b.storage, 'local:showHidden': true } });
    expect(await getHiddenView()).toBe('blurred');
    await applyBackup({ ...b, storage: { ...b.storage, 'local:showHidden': false } });
    expect(await getHiddenView()).toBe('hidden');
  });

  it("a feed's own settings are in settings and preferences backups; an older backup has none", async () => {
    const own = { ...DEFAULT_SETTINGS.ui.veilStyle, mode: 'deep' as const };
    const { ghostButton, buttonStyle, labelStyle } = DEFAULT_SETTINGS.ui;
    const ui = {
      ...DEFAULT_SETTINGS.ui,
      feedGhostButtons: { 'devto|home-feed-1': { ...ghostButton, vertical: 30 } },
      feedButtonStyles: { 'devto|home-feed-1': { ...buttonStyle, size: 44 } },
      feedLabelStyles: { 'devto|home-feed-1': { ...labelStyle, size: 15 } },
      feedVeilStyles: { 'devto|home-feed-1': own },
    };
    const feedTrays = { 'devto|home-feed-1': ['later'] };
    const actions = { ...DEFAULT_SETTINGS.actions, feedTrays };
    await saveSettings({ ...DEFAULT_SETTINGS, ui, actions });
    for (const kind of ['settings', 'preferences'] as const) {
      const b = parseBackup(JSON.stringify(await createBackup(kind, 5)));
      await saveSettings(DEFAULT_SETTINGS);
      await applyBackup(b);
      expect((await getSettings()).ui).toEqual(ui);
      expect((await getSettings()).actions.feedTrays).toEqual(feedTrays);
    }
    const old = await createBackup('settings', 5);
    const { mode: _, ...before } = DEFAULT_SETTINGS.ui.veilStyle;
    await applyBackup({
      ...old,
      storage: { ...old.storage, 'local:settings': { ui: { veilStyle: { ...before, blur: 3 } } } },
    });
    const restored = (await getSettings()).ui;
    expect((await getSettings()).actions.feedTrays).toEqual({});
    expect(restored.feedButtonStyles).toEqual({});
    expect(restored.veilStyle).toEqual({ ...DEFAULT_SETTINGS.ui.veilStyle, blur: 3 });
    expect(restored.feedVeilStyles).toEqual({});
  });

  it('every kind restores from its downloaded file', async () => {
    await ghostify(draft('a'), 1);
    await db.kept.add({ key: 'dev.to:k', at: 1 });
    await db.embeddings.add({ key: 'dev.to:a', model: 'm', dim: 2, vector: [0.5, 1] });
    await storage.setItem('local:settings', { ui: { semantic: true } });
    const file = async (kind: 'data' | 'settings' | 'full') =>
      parseBackup(JSON.stringify(await createBackup(kind, 5)));
    const [data, settings, full] = [await file('data'), await file('settings'), await file('full')];

    await Promise.all(db.tables.map((t) => t.clear()));
    await storage.removeItem('local:settings');
    await restoreBackup(data, 10);
    expect(await db.items.get('dev.to:a')).toMatchObject({ title: 'Post a' });
    expect(await db.kept.count()).toBe(1);
    expect(await db.embeddings.count()).toBe(0);
    expect(await storage.getItem('local:settings')).toBeNull();

    await restoreBackup(settings, 11);
    expect(await storage.getItem('local:settings')).toEqual({ ui: { semantic: true } });

    await Promise.all(db.tables.map((t) => t.clear()));
    await storage.removeItem('local:settings');
    await restoreBackup(full, 12);
    expect(await db.items.count()).toBe(1);
    expect(await db.embeddings.get('dev.to:a')).toMatchObject({ vector: [0.5, 1] });
    expect(await storage.getItem('local:settings')).toEqual({ ui: { semantic: true } });
  });

  it('moves items of tabs the settings no longer have to Ghostified', async () => {
    const { tabs, id } = newTab(DEFAULT_SETTINGS.tabs, 'Recipes');
    await saveSettings({ ...DEFAULT_SETTINGS, tabs });
    for (const k of ['a', 'b']) await ghostify(draft(k), 1);
    await setState('dev.to:a', id);
    await setState('dev.to:b', 'tab-gone');
    const b = await createBackup('data', 5);
    await db.items.clear();
    await applyBackup(b);
    expect((await db.items.get('dev.to:a'))?.state).toBe(id);
    expect((await db.items.get('dev.to:b'))?.state).toBe('ghost');
  });

  it('rejects files that are not Ghostify backups or carry secrets', () => {
    expect(() => parseBackup('{}')).toThrow('Not a Ghostify backup');
    expect(() =>
      parseBackup({ format: 'ghostify-backup', kind: 'full', tables: { secrets: [] } }),
    ).toThrow('never hold secrets');
    expect(() =>
      parseBackup({ format: 'ghostify-backup', kind: 'data', tables: { items: [1] } }),
    ).toThrow('Bad rows');
    expect(() =>
      parseBackup({ format: 'ghostify-backup', kind: 'data', dbVersion: db.verno + 1, tables: {} }),
    ).toThrow('newer Ghostify');
  });
});

describe('snapshots', () => {
  it('a restore takes a snapshot first, so it can be undone', async () => {
    await ghostify(draft('a'), 1);
    const first = await takeSnapshot('manual', 10);
    await ghostify(draft('b'), 2);
    await restoreBackup(await getSnapshot(first.id), 20);
    expect((await db.items.toArray()).map((i) => i.id)).toEqual(['a']);

    const [undo] = await listSnapshots();
    expect(undo).toMatchObject({ reason: 'before-restore', createdAt: 20 });
    expect(undo?.counts.items).toBe(2);
    await restoreBackup(await getSnapshot(undo?.id ?? ''), 30);
    expect(await db.items.count()).toBe(2);
  });

  it('snapshots leave out the AI log and decisions, and restoring one keeps them', async () => {
    await ghostify(draft('a'), 1);
    const job = { id: 'j', kind: 'enrich' as const, label: 'A', status: 'done' as const };
    await db.aiJobs.add({ ...job, pausable: true, createdAt: 1 });
    await db.decisions.add({ key: 'd', at: 1, answer: { exclude: false, confidence: 1 } });
    const snap = await getSnapshot((await takeSnapshot('manual', 10)).id);
    expect(snap.tables.aiJobs).toBeUndefined();
    expect(snap.tables.decisions).toBeUndefined();
    expect((await createBackup('full', 10)).tables.aiJobs).toHaveLength(1);

    await db.decisions.add({ key: 'e', at: 2, answer: { exclude: true, confidence: 1 } });
    await applyBackup(snap);
    expect(await db.aiJobs.count()).toBe(1);
    expect(await db.decisions.count()).toBe(2);
  });

  it('keeps the newest automatic snapshots and every manual one', async () => {
    await takeSnapshot('manual', 0);
    for (let t = 1; t <= MAX_AUTO_SNAPSHOTS + 2; t++) await takeSnapshot('before-rekey', t);
    const all = await listSnapshots();
    expect(all.filter((s) => s.reason === 'manual')).toHaveLength(1);
    expect(all.filter((s) => s.reason !== 'manual').map((s) => s.createdAt)).toEqual([
      7, 6, 5, 4, 3,
    ]);
    await expect(getSnapshot(all.at(-1)?.id ?? '')).resolves.toMatchObject({ kind: 'full' });
  });
});
