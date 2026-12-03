import {
  BUILTIN_ACTIONS,
  DEFAULT_ACTIONS,
  GHOSTIFY,
  MAX_TRAY,
  normalizeActions,
  trayFor,
} from '@/src/store/actions';
import { withDefaults } from '@/src/store/settings';

describe('action settings', () => {
  it('defaults to the six built-ins and a tray of five', () => {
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
    expect(trayFor(a).map((x) => x.label)).toEqual([
      'Bookmark',
      'Bookmark only',
      'Later',
      'View',
      'Snooze',
    ]);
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
      steps: [{ atomic: 'hide', wait: true }],
    });
    expect(a.list[2]).toEqual({
      id: 'mine',
      label: 'Mine',
      enabled: true,
      steps: [{ atomic: 'x', params: { n: 2 }, wait: false }],
    });
    // The ghost button's action can't be turned off; a built-in without steps keeps its own.
    expect(a.list[3]).toEqual(BUILTIN_ACTIONS[0]);
  });

  it('trays name known actions only, never Ghostify, at most eight', () => {
    const a = normalizeActions({
      list: [
        ...BUILTIN_ACTIONS,
        ...Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, label: `C${i}`, steps: [] })),
      ],
      tray: ['later', 'later', 'nope', GHOSTIFY, ...Array.from({ length: 10 }, (_, i) => `c${i}`)],
      siteTrays: { s1: ['snooze', 'nope'], s2: 'bad' },
    });
    expect(a.tray).toHaveLength(MAX_TRAY);
    expect(a.tray.slice(0, 2)).toEqual(['later', 'c0']);
    expect(a.siteTrays).toEqual({ s1: ['snooze'] });
    expect(trayFor(a, 's1').map((x) => x.id)).toEqual(['snooze']);
    expect(trayFor(a, 'other')).toHaveLength(MAX_TRAY);
  });

  it('leaves turned-off actions out of the tray', () => {
    const a = normalizeActions({
      list: BUILTIN_ACTIONS.map((b) => (b.id === 'later' ? { ...b, enabled: false } : b)),
    });
    expect(trayFor(a).map((x) => x.id)).toEqual([
      'bookmark-hide',
      'bookmark-only',
      'view',
      'snooze',
    ]);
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
});
