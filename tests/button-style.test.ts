import { DEFAULT_BUTTON_STYLE, normalizeStyle } from '@/src/store/button-style';
import { art, EMOJI_GHOST, GHOST_GLYPH } from '@/src/store/glyph';
import { styleFor, withDefaults } from '@/src/store/settings';

describe('button style', () => {
  it('defaults a missing style', () => {
    expect(normalizeStyle(undefined)).toEqual(DEFAULT_BUTTON_STYLE);
    expect(withDefaults({}).ui.buttonStyle).toEqual(DEFAULT_BUTTON_STYLE);
  });

  it('keeps valid fields and corrects the rest', () => {
    const s = normalizeStyle({
      glyph: 'emoji',
      size: 200,
      opacity: 0,
      fill: '#ABCDEF',
      fill2: 'red; background: url(x)',
      border: '#12345678',
      angle: Number.NaN,
      outer: { color: '#000', blur: -5 },
      gradient: 'yes',
    });
    expect(s).toMatchObject({
      glyph: EMOJI_GHOST,
      size: 56,
      opacity: 0.3,
      fill: '#abcdef',
      fill2: DEFAULT_BUTTON_STYLE.fill2,
      border: '#12345678',
      angle: DEFAULT_BUTTON_STYLE.angle,
      outer: { color: DEFAULT_BUTTON_STYLE.outer.color, blur: 0, y: DEFAULT_BUTTON_STYLE.outer.y },
      gradient: true,
    });
  });

  it('reads unknown animations as none and keeps the mist on unless turned off', () => {
    expect(normalizeStyle({ hover: 'wobble', click: 'squash', aura: 0 })).toMatchObject({
      hover: 'none',
      click: 'squash',
      aura: true,
    });
    expect(normalizeStyle({ hover: 'spin', aura: false })).toMatchObject({
      hover: 'spin',
      click: 'none',
      aura: false,
    });
  });

  it('prefers a site style over the global one', () => {
    const own = { ...DEFAULT_BUTTON_STYLE, fill: '#000000' };
    const s = withDefaults({ ui: { siteButtonStyles: { devto: { fill: '#000000' } } } as never });
    expect(s.ui.siteButtonStyles.devto).toEqual(own);
    expect(styleFor(s, 'devto')).toEqual(own);
    expect(styleFor(s, 'other')).toEqual(DEFAULT_BUTTON_STYLE);
    expect(styleFor(s)).toEqual(DEFAULT_BUTTON_STYLE);
  });
  it('migrates the glyph of looks from before 5.6 and keeps a new one', () => {
    expect(normalizeStyle({ glyph: 'ghost' }).glyph).toEqual(GHOST_GLYPH);
    expect(normalizeStyle({ glyph: 'emoji' }).glyph).toEqual(EMOJI_GHOST);
    expect(normalizeStyle({ glyph: art('eye') }).glyph).toEqual(art('eye'));
    expect(normalizeStyle({ glyph: { kind: 'char', char: '★' } }).glyph).toEqual({
      kind: 'char',
      char: '★',
    });
    expect(normalizeStyle({ glyph: { kind: 'button' } }).glyph).toEqual(GHOST_GLYPH);
    const s = withDefaults({ ui: { siteButtonStyles: { devto: { glyph: 'emoji' } } } as never });
    expect(s.ui.siteButtonStyles.devto?.glyph).toEqual(EMOJI_GHOST);
  });
});
