import type { TopAction } from '@/src/store/actions';
import { art, BUTTON, char } from '@/src/store/glyph';
import { applyPreferences, defaultPreferences, pickPreferences } from '@/src/store/preferences';
import { DEFAULT_SETTINGS, type Settings, withDefaults } from '@/src/store/settings';
import { newTab } from '@/src/store/tabs';

const custom: TopAction = {
  id: 'mine',
  label: 'Mine',
  enabled: true,
  glyph: art('star'),
  steps: [{ atomic: 'hide', wait: true }],
};

/** Defaults plus a custom action and tab, and changed preferences and non-preferences. */
function customised(): { s: Settings; tab: string } {
  const { tabs, id } = newTab(DEFAULT_SETTINGS.tabs, 'Recipes');
  const s = withDefaults({
    ...DEFAULT_SETTINGS,
    ai: { ...DEFAULT_SETTINGS.ai, enabled: true },
    ui: {
      ...DEFAULT_SETTINGS.ui,
      theme: 'dark',
      semantic: true,
      feedGhostButtons: {
        'devto|home-feed-1': { ...DEFAULT_SETTINGS.ui.ghostButton, vertical: 30 },
      },
      feedVeilStyles: { 'devto|home-feed-1': { ...DEFAULT_SETTINGS.ui.veilStyle, mode: 'deep' } },
    },
    page: { captureOffline: true },
    actions: {
      ...DEFAULT_SETTINGS.actions,
      list: [...DEFAULT_SETTINGS.actions.list, custom].reverse(),
      tray: ['mine', 'later'],
      feedTrays: { 'devto|home-feed-1': ['mine'] },
      longPressMs: 900,
    },
    tabs: {
      ...tabs,
      list: tabs.list.map((t) =>
        t.id === 'later' ? { ...t, label: 'Soon', glyph: char('⏳') } : t,
      ),
      popup: ['queued', id],
    },
  });
  return { s, tab: id };
}

describe('preferences', () => {
  it('round-trip through pick and apply, and leave the rest of the settings alone', () => {
    const { s } = customised();
    const p = JSON.parse(JSON.stringify(pickPreferences(s)));
    const back = applyPreferences(DEFAULT_SETTINGS, p);
    expect(back.ui).toEqual(s.ui);
    expect(back.page).toEqual(s.page);
    expect(back.actions.longPressMs).toBe(900);
    expect(back.tabs.list.find((t) => t.id === 'later')).toMatchObject({ label: 'Soon' });
    expect(back.ai).toEqual(DEFAULT_SETTINGS.ai);
    expect(p).not.toHaveProperty('ai');
    expect(JSON.stringify(p)).not.toContain('steps');
  });

  it('match actions and tabs by id: skip those missing, add none, keep steps', () => {
    const { s } = customised();
    const p = pickPreferences(s);
    const back = applyPreferences(DEFAULT_SETTINGS, p);
    expect(back.actions.list.map((a) => a.id)).not.toContain('mine');
    expect(back.actions.tray).toEqual(['later']);
    expect(back.tabs.list).toHaveLength(DEFAULT_SETTINGS.tabs.list.length);
    expect(back.tabs.popup).toEqual(['queued']);
    // Order follows the backup's (reversed list).
    expect(back.actions.list.map((a) => a.id)).toEqual(
      DEFAULT_SETTINGS.actions.list.map((a) => a.id).reverse(),
    );

    const renamed = {
      ...p,
      actions: {
        ...p.actions,
        list: p.actions.list.map((a) => (a.id === 'mine' ? { ...a, label: 'Ours', steps: [] } : a)),
      },
    };
    const mine = applyPreferences(s, renamed).actions.list.find((a) => a.id === 'mine');
    expect(mine).toMatchObject({ label: 'Ours', steps: custom.steps });
  });

  it('drop bad values', () => {
    const back = applyPreferences(DEFAULT_SETTINGS, {
      ui: { sort: 'nope' },
      actions: { longPressMs: 99999, tray: ['gone', 'later'], list: [{ id: 'later', glyph: 5 }] },
      tabs: { list: 'x' },
    });
    expect(back.actions.longPressMs).toBe(1500);
    expect(back.actions.tray).toEqual(['later']);
    expect(back.actions.list.find((a) => a.id === 'later')?.glyph).toEqual(art('later'));
    expect(back.tabs.list).toEqual(DEFAULT_SETTINGS.tabs.list);
    expect(applyPreferences(DEFAULT_SETTINGS, 'junk')).toEqual(DEFAULT_SETTINGS);
  });

  it('take an older backup’s Inbox as Queued and drop its Inbox size and glyph', () => {
    const back = applyPreferences(DEFAULT_SETTINGS, {
      actions: { inboxSize: 9 },
      tabs: { popup: ['ghost', 'inbox'], inboxGlyph: art('star') },
    });
    expect(back.tabs).toEqual({ ...DEFAULT_SETTINGS.tabs, popup: ['ghost', 'queued'] });
    expect(back.actions).toEqual(DEFAULT_SETTINGS.actions);
  });

  it('defaults reset built-ins, keep custom names with the ghost button glyph', () => {
    const { s, tab } = customised();
    const reset = applyPreferences(s, defaultPreferences(s));
    expect(reset.ui).toEqual(DEFAULT_SETTINGS.ui);
    expect(reset.page).toEqual(DEFAULT_SETTINGS.page);
    expect(reset.ai.enabled).toBe(true);
    expect(reset.actions.tray).toEqual(DEFAULT_SETTINGS.actions.tray);
    expect(reset.actions.list.map((a) => a.id)).toEqual([
      ...DEFAULT_SETTINGS.actions.list.map((a) => a.id),
      'mine',
    ]);
    expect(reset.actions.list.at(-1)).toMatchObject({
      label: 'Mine',
      glyph: BUTTON,
      steps: custom.steps,
    });
    expect(reset.tabs.list.find((t) => t.id === 'later')).toMatchObject({
      label: 'Later',
      glyph: art('later'),
    });
    expect(reset.tabs.list.at(-1)).toMatchObject({ id: tab, label: 'Recipes', glyph: BUTTON });
    expect(reset.tabs.popup).toEqual(DEFAULT_SETTINGS.tabs.popup);
  });
});

describe('preference storage keys', () => {
  it('cover the Grab panel and are all in settings backups', async () => {
    const { PREFERENCE_KEYS } = await import('@/src/store/preferences');
    const { SETTINGS_KEYS } = await import('@/src/store/backup');
    expect(PREFERENCE_KEYS).toContain('local:grabAdvanced');
    for (const k of PREFERENCE_KEYS) expect(SETTINGS_KEYS).toContain(k);
  });
});
