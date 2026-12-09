/**
 * Glyphs: what a ghost button, a tray button, a pin or a tab shows on its tile. Types and
 * validation only (no art), so content scripts and the store stay light.
 */

/** Ghostify's own drawn glyphs (`src/ui/glyph-art.ts`). */
export const ART_IDS = [
  'ghost',
  'bookmark',
  'bookmark-eye',
  'later',
  'snooze',
  'eye',
  'inbox',
  'folder',
  'star',
  'heart',
  'bolt',
  'check',
  'link',
  'copy',
  'archive',
  'sparkle',
  'queue',
] as const;
export type ArtId = (typeof ART_IDS)[number];

/** A drawn glyph; `color` and `face` override the look's Ghost and Face colors. */
export interface ArtGlyph {
  kind: 'art';
  id: ArtId;
  color?: string;
  face?: string;
}
/** One Unicode character (an emoji or a symbol); `color` overrides the look's Ghost color. */
export interface CharGlyph {
  kind: 'char';
  char: string;
  color?: string;
}
/** The ghost button's own glyph (its look's, so a site's look on that site). */
export interface ButtonRef {
  kind: 'button';
}
export type Glyph = ButtonRef | ArtGlyph | CharGlyph;
/** A glyph the ghost button itself can show; its colors come from the look. */
export type ButtonGlyph = ArtGlyph | CharGlyph;

export const BUTTON: ButtonRef = { kind: 'button' };
export const art = (id: ArtId): ArtGlyph => ({ kind: 'art', id });
export const char = (c: string): CharGlyph => ({ kind: 'char', char: c });
export const GHOST_GLYPH = art('ghost');
export const EMOJI_GHOST = char('👻');

/** Longest stored character, in UTF-16 units (family and flag emoji fit). */
export const MAX_CHAR = 16;

const HEX = /^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i;
/** Whether a stored color is `#rrggbb(aa)`. */
export const isHex = (v: unknown): v is string => typeof v === 'string' && HEX.test(v);
const hex = (v: unknown) => (isHex(v) ? v.toLowerCase() : undefined);

/**
 * Controls, surrogates, private use, separators and blanks, and format characters other than
 * the joiner and the tag characters emoji sequences are made of (so no bidi overrides).
 */
const BAD = /[\p{Cc}\p{Cs}\p{Co}\p{Z}\s]|(?![‍\u{e0020}-\u{e007f}])\p{Cf}/u;
let segmenter: Intl.Segmenter | undefined;

/** Whether `s` is one visible character (one grapheme) Ghostify can show as a glyph. */
export function isGlyphChar(s: unknown): s is string {
  if (typeof s !== 'string' || !s || s.length > MAX_CHAR || BAD.test(s)) return false;
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  let n = 0;
  for (const _ of segmenter.segment(s)) if (++n > 1) return false;
  return true;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

/** A stored glyph made safe to use, else `fallback`; `button` only where `allowButton`. */
export function normalizeGlyph(v: unknown, fallback: Glyph, allowButton: true): Glyph;
export function normalizeGlyph(v: unknown, fallback: ButtonGlyph, allowButton?: false): ButtonGlyph;
export function normalizeGlyph(v: unknown, fallback: Glyph, allowButton = false): Glyph {
  if (!isObj(v)) return fallback;
  if (v.kind === 'button') return allowButton ? BUTTON : fallback;
  const color = hex(v.color);
  if (v.kind === 'art' && ART_IDS.includes(v.id as ArtId)) {
    const face = hex(v.face);
    return { kind: 'art', id: v.id as ArtId, ...(color && { color }), ...(face && { face }) };
  }
  if (v.kind === 'char' && isGlyphChar(v.char))
    return { kind: 'char', char: v.char, ...(color && { color }) };
  return fallback;
}

/** The glyph to draw: `button` becomes the look's glyph. */
export const resolveGlyph = (g: Glyph, look: ButtonGlyph): ButtonGlyph =>
  g.kind === 'button' ? look : g;
