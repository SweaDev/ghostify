import { art, BUTTON, char } from '@/src/store/glyph';
import { DEFAULT_SETTINGS, withDefaults } from '@/src/store/settings';
import {
  BUILTIN_TABS,
  DEFAULT_TABS,
  deleteTab,
  INBOX,
  MAX_TAB_LABEL,
  MAX_TABS,
  newTab,
  normalizeTabs,
  pageTabs,
  tabGlyph,
  tabLabel,
  targetTabs,
} from '@/src/store/tabs';

describe('tab settings', () => {
  it('defaults to the built-in tabs, the popup without Viewed', () => {
    const t = withDefaults({}).tabs;
    expect(t).toEqual(DEFAULT_TABS);
    expect(t.list.map((x) => x.label)).toEqual([
      'Bookmarked',
      'Ghostified',
      'Later',
      'Snoozed',
      'Viewed',
    ]);
    expect(t.popup).toEqual([INBOX, 'bookmark', 'ghost', 'later', 'snoozed']);
    expect(pageTabs(t)).toEqual([...t.popup, 'viewed']);
  });

  it('keeps names, drops unknown and repeated tabs, and brings back missing built-ins', () => {
    const t = normalizeTabs({
      list: [
        { id: 'later', label: 'Read later' },
        { id: 'ghost', label: '  ' },
        { id: 'later', label: 'Dupe' },
        { id: 'nope', label: 'Nope' },
        { id: 'viewed', label: 'x'.repeat(40) },
        'bad',
      ],
      popup: ['later', INBOX, 'later', 'nope', 7, 'viewed'],
    });
    expect(t.list.map((x) => x.id)).toEqual(['later', 'ghost', 'viewed', 'bookmark', 'snoozed']);
    expect(t.list[0]).toEqual({
      id: 'later',
      label: 'Read later',
      builtin: true,
      glyph: art('later'),
    });
    expect(tabLabel(t, 'ghost')).toBe('Ghostified');
    expect(tabLabel(t, 'viewed')).toHaveLength(MAX_TAB_LABEL);
    expect(t.popup).toEqual(['later', INBOX, 'viewed']);
  });

  it('lets the popup leave Inbox and every tab out', () => {
    const t = normalizeTabs({ popup: [] });
    expect(t.popup).toEqual([]);
    expect(t.list).toEqual(BUILTIN_TABS);
    expect(pageTabs(t)).toEqual([INBOX, 'bookmark', 'ghost', 'later', 'snoozed', 'viewed']);
  });

  it('names Inbox, and a tab it does not know by its id', () => {
    expect(tabLabel(DEFAULT_TABS, INBOX)).toBe('Inbox');
    expect(tabLabel(DEFAULT_TABS, 'later')).toBe('Later');
    expect(tabLabel(DEFAULT_TABS, 'tab-gone')).toBe('tab-gone');
  });

  it('keeps tabs of the user’s own, named, at most MAX_TABS, after a bad id is dropped', () => {
    const t = normalizeTabs({
      list: [
        { id: 'tab-recipes', label: 'Recipes' },
        { id: 'tab-blank', label: ' ' },
        { id: 'tab-BAD!', label: 'Bad' },
        { id: 'recipes', label: 'No prefix' },
        ...Array.from({ length: MAX_TABS }, (_, i) => ({ id: `tab-${i}`, label: `T${i}` })),
      ],
      popup: [INBOX, 'tab-recipes', 'tab-BAD!'],
    });
    const custom = t.list.filter((x) => !x.builtin);
    expect(custom).toHaveLength(MAX_TABS);
    expect(custom.slice(0, 2)).toEqual([
      { id: 'tab-recipes', label: 'Recipes', glyph: BUTTON },
      { id: 'tab-blank', label: 'Tab', glyph: BUTTON },
    ]);
    expect(t.popup).toEqual([INBOX, 'tab-recipes']);
    expect(pageTabs(t)).toContain('tab-0');
  });

  it('adds a new tab to the list and the popup', () => {
    const { tabs, id } = newTab(DEFAULT_TABS, 'Recipes');
    expect(id).toMatch(/^tab-[a-z0-9-]+$/);
    expect(tabs.list.at(-1)).toEqual({ id, label: 'Recipes', glyph: BUTTON });
    expect(tabs.popup.at(-1)).toBe(id);
    expect(normalizeTabs(tabs)).toEqual(tabs);
  });

  it('offers every tab but Snoozed as a target', () => {
    const { tabs, id } = newTab(DEFAULT_TABS, 'Recipes');
    expect(targetTabs(tabs).map((x) => x.id)).toEqual(['bookmark', 'ghost', 'later', 'viewed', id]);
  });

  it('deletes a tab of the user’s own and points its steps elsewhere, never a built-in one', () => {
    const { tabs, id } = newTab(DEFAULT_TABS, 'Recipes');
    const fill = { atomic: 'add-to-tab', params: { tab: id }, wait: true };
    const s = {
      ...DEFAULT_SETTINGS,
      tabs,
      actions: {
        ...DEFAULT_SETTINGS.actions,
        list: [
          ...DEFAULT_SETTINGS.actions.list,
          {
            id: 'custom-1',
            label: 'Recipe',
            enabled: true,
            glyph: BUTTON,
            steps: [{ atomic: 'hide', wait: true }, fill],
          },
        ],
      },
    };
    const next = deleteTab(s, id, 'bookmark');
    expect(next.tabs).toEqual(DEFAULT_TABS);
    expect(next.actions.list.at(-1)?.steps[1]).toEqual({ ...fill, params: { tab: 'bookmark' } });
    // Other actions are left as they were.
    expect(next.actions.list[0]).toBe(s.actions.list[0]);
    expect(deleteTab(s, 'later', 'ghost')).toBe(s);
    expect(deleteTab(s, id, 'snoozed')).toBe(s);
  });
  it('gives tabs their glyphs, keeps a chosen one and starts tabs of your own as the ghost button', () => {
    expect(DEFAULT_TABS.list.map((x) => x.glyph)).toEqual([
      art('bookmark'),
      BUTTON,
      art('later'),
      art('snooze'),
      art('eye'),
    ]);
    expect(tabGlyph(DEFAULT_TABS, INBOX)).toEqual(art('inbox'));
    // Tabs stored before 5.6 have no glyph.
    const old = normalizeTabs({
      list: [
        { id: 'viewed', label: 'Seen' },
        { id: 'tab-recipes', label: 'Recipes' },
      ],
    });
    expect(tabGlyph(old, 'viewed')).toEqual(art('eye'));
    expect(tabGlyph(old, 'tab-recipes')).toEqual(BUTTON);
    expect(old.inboxGlyph).toEqual(art('inbox'));
    const t = normalizeTabs({
      list: [{ id: 'later', label: 'Later', glyph: char('★') }],
      inboxGlyph: { kind: 'char', char: 'bad glyph' },
    });
    expect(tabGlyph(t, 'later')).toEqual(char('★'));
    expect(t.inboxGlyph).toEqual(art('inbox'));
    expect(tabGlyph(t, 'tab-gone')).toEqual(BUTTON);
  });
});
