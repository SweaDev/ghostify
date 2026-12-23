import { DEFAULT_ACTIONS, normalizeActions, offeredOn, trayFor } from '@/src/store/actions';
import { feedKey, ofFeeds } from '@/src/store/feed-key';
import {
  DEFAULT_SETTINGS,
  feedLooksOf,
  labelFor,
  lookFor,
  placementFor,
  type Settings,
  styleFor,
  veilFor,
  withDefaults,
} from '@/src/store/settings';

const D = DEFAULT_SETTINGS.ui;
const HOME = feedKey('devto', 'home-feed-1');
const TOP = feedKey('devto', 'top-feed-1');

/** Everything set for all sites, for dev.to and for its home feed. */
const settings = withDefaults({
  ui: {
    ...D,
    siteGhostButtons: { devto: { ...D.ghostButton, vertical: 1 } },
    feedGhostButtons: { [HOME]: { ...D.ghostButton, vertical: 2 } },
    siteButtonStyles: { devto: { ...D.buttonStyle, size: 40 } },
    // Stored values are clamped like the others.
    feedButtonStyles: { [HOME]: { ...D.buttonStyle, size: 9999 } },
    siteLabelStyles: { devto: { ...D.labelStyle, size: 11 } },
    feedLabelStyles: { [HOME]: { ...D.labelStyle, size: 12 } },
    siteVeilStyles: { devto: { ...D.veilStyle, mode: 'media' } },
    feedVeilStyles: { [HOME]: { ...D.veilStyle, mode: 'deep', radius: 99 } },
  },
  actions: {
    ...DEFAULT_ACTIONS,
    tray: ['queue'],
    siteTrays: { devto: ['later'] },
    feedTrays: { [HOME]: ['snooze', 'nope'], [TOP]: 'bad' as never },
  },
});

describe('what a feed has of its own', () => {
  it.each([
    ['position', (s: Settings, ...at: string[]) => placementFor(s, ...at).vertical, [2, 1, 8]],
    [
      'labels',
      (s: Settings, ...at: string[]) => labelFor(s, ...at).size,
      [12, 11, D.labelStyle.size],
    ],
    ['veil', (s: Settings, ...at: string[]) => veilFor(s, ...at).mode, ['deep', 'media', 'veil']],
    [
      'tray',
      (s: Settings, ...at: string[]) => trayFor(s.actions, ...at)[0]?.id,
      ['snooze', 'later', 'queue'],
    ],
  ] as const)('%s: the feed’s, else its site’s, else the one for all sites', (_, read, want) => {
    const [feed, site, all] = want;
    expect(read(settings, 'devto', 'home-feed-1')).toBe(feed);
    expect(read(settings, 'devto', 'top-feed-1')).toBe(site);
    expect(read(settings, 'devto')).toBe(site);
    expect(read(settings, 'other', 'home-feed-1')).toBe(all);
    expect(read(settings)).toBe(all);
  });

  it('look: the feed’s, clamped, else its site’s, else the one for all sites', () => {
    const own = styleFor(settings, 'devto', 'home-feed-1').size;
    expect(own).toBeGreaterThan(40);
    expect(own).toBeLessThan(9999);
    expect(styleFor(settings, 'devto', 'top-feed-1').size).toBe(40);
    expect(styleFor(settings).size).toBe(D.buttonStyle.size);
    expect(veilFor(settings, 'devto', 'home-feed-1').radius).toBe(16);
  });

  it('gives a page the whole look of each feed that has something of its own', () => {
    expect(feedLooksOf(settings, 'devto')).toEqual({
      'home-feed-1': lookFor(settings, 'devto', 'home-feed-1'),
    });
    expect(feedLooksOf(settings, 'dev')).toEqual({});
    // One own setting is enough; the rest is the site's.
    const s = withDefaults({
      ui: { ...D, siteLabelStyles: settings.ui.siteLabelStyles },
      actions: { ...DEFAULT_ACTIONS, feedTrays: { [TOP]: [] } },
    });
    const look = feedLooksOf(s, 'devto')['top-feed-1'];
    expect(look?.tray).toEqual([]);
    expect(look?.label.size).toBe(11);
  });

  it('older settings have nothing per feed, and a 9.0 feed veil is kept', () => {
    const s = withDefaults({
      ui: { feedVeilStyles: { 'devto|home-feed-1': { ...D.veilStyle, mode: 'deep' } } } as never,
    });
    expect(s.ui).toMatchObject({ feedGhostButtons: {}, feedButtonStyles: {}, feedLabelStyles: {} });
    expect(s.actions.feedTrays).toEqual({});
    expect(veilFor(s, 'devto', 'home-feed-1').mode).toBe('deep');
  });

  it('feed trays name known actions only', () => {
    expect(settings.actions.feedTrays).toEqual({ [HOME]: ['snooze'] });
    expect(normalizeActions({ feedTrays: 'bad' }).feedTrays).toEqual({});
  });

  it('an action is offered on a site by its tray or one of its feeds’', () => {
    const a = settings.actions;
    expect(offeredOn(a, 'devto', 'later')).toBe(true);
    expect(offeredOn(a, 'devto', 'snooze')).toBe(true);
    expect(offeredOn(a, 'devto', 'queue')).toBe(false);
    expect(offeredOn(a, 'other', 'snooze')).toBe(false);
    const off = { ...a, list: a.list.map((x) => ({ ...x, enabled: x.id !== 'snooze' })) };
    expect(offeredOn(off, 'devto', 'snooze')).toBe(false);
  });

  it('reads a site’s feeds by name', () => {
    expect(ofFeeds({ [HOME]: 1, [TOP]: 2, 'dev|x': 3 }, 'devto')).toEqual({
      'home-feed-1': 1,
      'top-feed-1': 2,
    });
  });
});
