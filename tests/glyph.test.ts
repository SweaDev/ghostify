import { describe, expect, it } from 'vitest';
import {
  ART_IDS,
  art,
  BUTTON,
  char,
  GHOST_GLYPH,
  isGlyphChar,
  normalizeGlyph,
  resolveGlyph,
} from '@/src/store/glyph';

describe('glyph', () => {
  it('keeps valid glyphs and their colors', () => {
    for (const id of ART_IDS) expect(normalizeGlyph(art(id), BUTTON, true)).toEqual(art(id));
    expect(
      normalizeGlyph({ kind: 'art', id: 'eye', color: '#ABCDEF', face: '#00000080' }, BUTTON, true),
    ).toEqual({ kind: 'art', id: 'eye', color: '#abcdef', face: '#00000080' });
    expect(normalizeGlyph({ kind: 'char', char: '★', color: '#ff0000' }, GHOST_GLYPH)).toEqual({
      kind: 'char',
      char: '★',
      color: '#ff0000',
    });
    expect(normalizeGlyph(BUTTON, GHOST_GLYPH, true)).toEqual(BUTTON);
  });

  it('drops bad colors and a face on a character', () => {
    expect(
      normalizeGlyph({ kind: 'art', id: 'eye', color: 'red;x', face: 'url(x)' }, BUTTON, true),
    ).toEqual(art('eye'));
    expect(normalizeGlyph({ kind: 'char', char: '★', face: '#000000' }, BUTTON, true)).toEqual(
      char('★'),
    );
  });

  it('falls back for unknown or unsafe glyphs', () => {
    for (const v of [
      undefined,
      'ghost',
      { kind: 'art', id: 'nope' },
      { kind: 'char', char: 'ab' },
      { kind: 'char', char: '' },
      { kind: 'char', char: ' ' },
      { kind: 'char', char: String.fromCharCode(0x202e) },
      { kind: 'char', char: '\n' },
      { kind: 'char', char: `<${'x'.repeat(20)}` },
      { kind: 'nope' },
    ])
      expect(normalizeGlyph(v, GHOST_GLYPH)).toBe(GHOST_GLYPH);
  });

  it('refuses the ghost button reference where it is not allowed', () => {
    expect(normalizeGlyph(BUTTON, GHOST_GLYPH)).toBe(GHOST_GLYPH);
  });

  it('accepts one grapheme, emoji sequences included', () => {
    for (const c of ['👻', '★', '→', '👁️', '👨‍👩‍👧‍👦', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', '1️⃣', '<'])
      expect(isGlyphChar(c)).toBe(true);
    for (const c of ['👻👻', 'ab', String.fromCharCode(0x200b), String.fromCharCode(0xa0)])
      expect(isGlyphChar(c)).toBe(false);
  });

  it('resolves the ghost button reference to the look', () => {
    expect(resolveGlyph(BUTTON, char('👻'))).toEqual(char('👻'));
    expect(resolveGlyph(art('eye'), GHOST_GLYPH)).toEqual(art('eye'));
  });
});
