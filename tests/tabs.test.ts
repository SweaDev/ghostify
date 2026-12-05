import { withDefaults } from '@/src/store/settings';
import {
  BUILTIN_TABS,
  DEFAULT_TABS,
  INBOX,
  MAX_TAB_LABEL,
  normalizeTabs,
  pageTabs,
  tabLabel,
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
    expect(t.list[0]).toEqual({ id: 'later', label: 'Read later', builtin: true });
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
});
