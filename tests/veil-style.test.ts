import {
  DEFAULT_SETTINGS,
  feedVeilKey,
  feedVeilsOf,
  veilFor,
  withDefaults,
} from '@/src/store/settings';
import { DEFAULT_VEIL_STYLE, normalizeVeil } from '@/src/store/veil-style';

describe('veil style', () => {
  it('clamps and falls back to the default', () => {
    expect(
      normalizeVeil({
        color: 'violet',
        opacity: 90,
        blur: -1,
        saturation: 100,
        border: '#FF000080',
        borderWidth: 9,
        borderStyle: 'wavy',
        radius: 40,
        shadow: 'strong',
        shadowColor: 42,
      }),
    ).toEqual({
      ...DEFAULT_VEIL_STYLE,
      opacity: 60,
      blur: 0,
      saturation: 100,
      border: '#ff000080',
      borderWidth: 4,
      radius: 16,
      shadow: 'strong',
    });
    expect(normalizeVeil(undefined)).toEqual(DEFAULT_VEIL_STYLE);
    expect(normalizeVeil({ blur: 3 })).toEqual({ ...DEFAULT_VEIL_STYLE, blur: 3 });
  });

  it('older settings get the default, which is the veil as it looked before', () => {
    const s = withDefaults({ ui: { theme: 'dark' } as never });
    expect(s.ui.veilStyle).toEqual(DEFAULT_VEIL_STYLE);
    expect(s.ui.siteVeilStyles).toEqual({});
    expect(s.ui.feedVeilStyles).toEqual({});
    expect(DEFAULT_VEIL_STYLE).toMatchObject({ color: '#7c5cff', opacity: 12, blur: 6 });
  });

  it('has a mode: an older or unknown one is Veil', () => {
    const { mode: _, ...old } = DEFAULT_VEIL_STYLE;
    expect(normalizeVeil({ ...old, blur: 9 })).toEqual({ ...DEFAULT_VEIL_STYLE, blur: 9 });
    expect(DEFAULT_VEIL_STYLE.mode).toBe('veil');
    expect(normalizeVeil({ mode: 'deep' }).mode).toBe('deep');
    expect(normalizeVeil({ mode: 'media' }).mode).toBe('media');
    expect(normalizeVeil({ mode: 'opaque' }).mode).toBe('veil');
  });

  it("a feed's own veil wins over its site's, on that feed only, by its name", () => {
    const site = { ...DEFAULT_VEIL_STYLE, mode: 'media' as const };
    const s = withDefaults({
      ui: {
        ...DEFAULT_SETTINGS.ui,
        siteVeilStyles: { devto: site },
        feedVeilStyles: {
          [feedVeilKey('devto', 'home-feed-1')]: { mode: 'deep', radius: 99 } as never,
        },
      },
    });
    expect(veilFor(s, 'devto', 'home-feed-1')).toEqual({
      ...DEFAULT_VEIL_STYLE,
      mode: 'deep',
      radius: 16,
    });
    expect(veilFor(s, 'devto', 'top-feed-1')).toEqual(site);
    expect(veilFor(s, 'other', 'home-feed-1')).toEqual(DEFAULT_VEIL_STYLE);
    expect(Object.keys(feedVeilsOf(s, 'devto'))).toEqual(['home-feed-1']);
    expect(feedVeilsOf(s, 'dev')).toEqual({});
  });

  it("a site's own veil wins on that site", () => {
    const own = { ...DEFAULT_VEIL_STYLE, color: '#000000' };
    const s = withDefaults({
      ui: { ...DEFAULT_SETTINGS.ui, siteVeilStyles: { devto: { ...own, radius: 99 } } },
    });
    expect(veilFor(s, 'devto')).toEqual({ ...own, radius: 16 });
    expect(veilFor(s, 'other')).toEqual(DEFAULT_VEIL_STYLE);
    expect(veilFor(s)).toEqual(DEFAULT_VEIL_STYLE);
  });
});
