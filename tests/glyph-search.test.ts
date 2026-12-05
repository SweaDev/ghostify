import { type GlyphRow, loadGlyphNames, MAX_HITS, searchGlyphs } from '@/src/ui/glyph-search';

const ROWS: GlyphRow[] = [
  ['👀', 'eyes', 'look see'],
  ['👁️', 'eye', 'body'],
  ['😴', 'sleeping face', 'zzz tired'],
  ['→', 'rightwards arrow', ''],
  ['⇒', 'rightwards double arrow', ''],
  ['★', 'black star', ''],
];
const chars = (q: string, rows: readonly GlyphRow[] = ROWS) =>
  searchGlyphs(rows, q).map((h) => h.char);

describe('glyph search', () => {
  it('puts an exact name first, then whole words and prefixes', () => {
    expect(chars('eye')).toEqual(['👁️', '👀']);
    expect(chars('EYES')[0]).toBe('👀');
  });

  it('needs every word to match a name or a keyword', () => {
    expect(chars('right arrow')).toEqual(['→', '⇒']);
    expect(chars('double arrow')).toEqual(['⇒']);
    expect(chars('star arrow')).toEqual([]);
    expect(chars('zzz')).toEqual(['😴']);
    expect(chars('tir')).toEqual(['😴']);
  });

  it('lists the first glyphs for an empty query, and caps the results', () => {
    expect(chars('  ')).toEqual(ROWS.map((r) => r[0]));
    const many = Array.from({ length: 500 }, (_, i): GlyphRow => [`${i}`, `arrow ${i}`, '']);
    expect(searchGlyphs(many, 'arrow')).toHaveLength(MAX_HITS);
  });

  it('finds emoji and symbols in the real table', async () => {
    const rows = await loadGlyphNames();
    expect(rows.length).toBeGreaterThan(3000);
    expect(chars('eye', rows)[0]).toBe('👁️');
    expect(chars('right arrow', rows)).toContain('→');
    expect(chars('ghost', rows)[0]).toBe('👻');
    expect(chars('black star', rows)[0]).toBe('★');
  });
});
