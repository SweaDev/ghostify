import {
  BUILTIN_ACTIONS,
  DEFAULT_ACTIONS,
  GHOSTIFY,
  MAX_TRAY,
  normalizeActions,
  pageFor,
  trayFor,
} from '@/src/store/actions';
import { art, BUTTON } from '@/src/store/glyph';
import { withDefaults } from '@/src/store/settings';

describe('action settings', () => {
  it('defaults to the six built-ins, with the page card and tray in one order', () => {
    const a = withDefaults({}).actions;
    expect(a).toEqual(DEFAULT_ACTIONS);
    expect(a.list.map((x) => x.id)).toEqual([
      'ghostify',
      'bookmark-hide',
      'bookmark-only',
      'later',
      'view',
      'snooze',
    ]);
    const order = ['Bookmark', 'Ghostify', 'Later', 'Snooze'];
    expect(trayFor(a).map((x) => x.label)).toEqual(order);
    expect(pageFor(a).map((x) => x.label)).toEqual(order);
    expect(a).toMatchObject({ inboxSize: 5, longPressMs: 500 });
  });

  it('keeps edits, adds custom actions and brings back missing built-ins', () => {
    const a = normalizeActions({
      list: [
        { id: 'later', label: 'Read later', enabled: false, steps: [{ atomic: 'hide' }] },
        { id: 'snooze', label: '   ' },
        {
          id: 'mine',
          label: 'Mine',
          steps: [{ atomic: 'x', params: { n: 2, bad: {} }, wait: false }],
        },
        { id: 'mine', label: 'Dupe' },
        { label: 'no id' },
        { id: GHOSTIFY, enabled: false },
      ],
    });
    expect(a.list.map((x) => x.id)).toEqual([
      'later',
      'snooze',
      'mine',
      GHOSTIFY,
      'bookmark-hide',
      'bookmark-only',
      'view',
    ]);
    expect(a.list[1]?.label).toBe('Snooze');
    expect(a.list[0]).toEqual({
      id: 'later',
      label: 'Read later',
      enabled: false,
      builtin: true,
      glyph: art('later'),
      steps: [{ atomic: 'hide', wait: true }],
    });
    expect(a.list[2]).toEqual({
      id: 'mine',
      label: 'Mine',
      enabled: true,
      glyph: BUTTON,
      steps: [{ atomic: 'x', params: { n: 2 }, wait: false }],
    });
    // The ghost button's action can't be turned off; a built-in without steps keeps its own.
    expect(a.list[3]).toEqual(BUILTIN_ACTIONS[0]);
  });

  it('trays and the page card name known actions only, Ghostify too, at most eight', () => {
    const a = normalizeActions({
      list: [
        ...BUILTIN_ACTIONS,
        ...Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, label: `C${i}`, steps: [] })),
      ],
      tray: ['later', 'later', 'nope', GHOSTIFY, ...Array.from({ length: 10 }, (_, i) => `c${i}`)],
      page: [GHOSTIFY, 'nope', 'view', GHOSTIFY],
      siteTrays: { s1: ['snooze', 'nope'], s2: 'bad' },
    });
    expect(a.tray).toHaveLength(MAX_TRAY);
    expect(a.tray.slice(0, 3)).toEqual(['later', GHOSTIFY, 'c0']);
    expect(a.page).toEqual([GHOSTIFY, 'view']);
    expect(a.siteTrays).toEqual({ s1: ['snooze'] });
    expect(trayFor(a, 's1').map((x) => x.id)).toEqual(['snooze']);
    expect(trayFor(a, 'other')).toHaveLength(MAX_TRAY);
  });

  it('leaves turned-off actions out of the tray and the page card', () => {
    const a = normalizeActions({
      list: BUILTIN_ACTIONS.map((b) => (b.id === 'later' ? { ...b, enabled: false } : b)),
    });
    const ids = ['bookmark-hide', GHOSTIFY, 'snooze'];
    expect(trayFor(a).map((x) => x.id)).toEqual(ids);
    expect(pageFor(a).map((x) => x.id)).toEqual(ids);
  });

  it('gives settings from before the page card the new tray when theirs was the old default', () => {
    const old = ['bookmark-hide', 'bookmark-only', 'later', 'view', 'snooze'];
    expect(normalizeActions({ tray: old }).tray).toEqual(DEFAULT_ACTIONS.tray);
    // A tray set up later, or a changed one, is kept.
    expect(normalizeActions({ tray: old, page: [] }).tray).toEqual(old);
    expect(normalizeActions({ tray: old.slice(1) }).tray).toEqual(old.slice(1));
    expect(normalizeActions({ tray: old, siteTrays: { s: old } }).siteTrays).toEqual({ s: old });
  });

  it('clamps the inbox size and long press', () => {
    const a = normalizeActions({ inboxSize: 0, longPressMs: 99_999 });
    expect(a).toMatchObject({ inboxSize: 1, longPressMs: 1500 });
  });

  it('gives older settings the View action and keeps their tray', () => {
    const a = normalizeActions({
      list: BUILTIN_ACTIONS.filter((b) => b.id !== 'view'),
      tray: ['later', 'snooze'],
    });
    expect(a.list.at(-1)).toEqual(BUILTIN_ACTIONS.find((b) => b.id === 'view'));
    expect(a.tray).toEqual(['later', 'snooze']);
  });
  it('gives actions their glyphs and keeps a chosen one', () => {
    expect(Object.fromEntries(BUILTIN_ACTIONS.map((a) => [a.id, a.glyph]))).toEqual({
      [GHOSTIFY]: BUTTON,
      'bookmark-hide': art('bookmark'),
      'bookmark-only': art('bookmark-eye'),
      later: art('later'),
      view: art('eye'),
      snooze: art('snooze'),
    });
    const a = normalizeActions({
      list: [
        { id: 'later', label: 'Later', glyph: { kind: 'char', char: '⏳', color: '#FF0000' } },
        { id: 'view', label: 'View', glyph: { kind: 'art', id: 'nope' } },
        { id: GHOSTIFY, label: 'Ghostify', glyph: art('star') },
      ],
    });
    expect(a.list[0]?.glyph).toEqual({ kind: 'char', char: '⏳', color: '#ff0000' });
    expect(a.list[1]?.glyph).toEqual(art('eye'));
    expect(a.list[2]?.glyph).toEqual(art('star'));
  });
});
