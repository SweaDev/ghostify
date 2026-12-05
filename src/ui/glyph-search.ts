/**
 * Searching Unicode glyphs by name: emoji by their CLDR names and keywords, symbols by their
 * Unicode names. The table (`glyph-names.json`, made by `scripts/gen-glyph-names.ts`) loads on
 * first use, so only the glyph picker pays for it.
 */

/** `[character, name, keywords]`; keywords are space-separated. */
export type GlyphRow = readonly [string, string, string];
export interface GlyphHit {
  char: string;
  name: string;
}

/** Most results shown at once. */
export const MAX_HITS = 240;

let table: Promise<readonly GlyphRow[]> | undefined;
/** The names table, loaded once. */
export const loadGlyphNames = () =>
  (table ??= import('./glyph-names.json').then((m) => m.default as unknown as GlyphRow[]));

const WORD = /[\s,-]+/;
const words = (s: string) => s.toLowerCase().split(WORD).filter(Boolean);

/** How well one query word matches a glyph (0: not at all). */
function wordScore(w: string, name: string, nameWords: string[], keys: string[]) {
  if (nameWords.includes(w)) return 4;
  if (nameWords.some((n) => n.startsWith(w))) return 3;
  if (keys.includes(w)) return 2;
  if (keys.some((k) => k.startsWith(w)) || name.includes(w)) return 1;
  return 0;
}

/**
 * Glyphs whose name or keywords match every word of `query`, best first: an exact name, then
 * whole words, prefixes, keywords and parts of words, shorter names first among equals, then
 * table order (emoji before symbols). An empty query gives the table's first glyphs.
 */
export function searchGlyphs(rows: readonly GlyphRow[], query: string, max = MAX_HITS): GlyphHit[] {
  const q = words(query);
  const hit = ([char, name]: GlyphRow): GlyphHit => ({ char, name });
  if (!q.length) return rows.slice(0, max).map(hit);
  const phrase = q.join(' ');
  const scored: { row: GlyphRow; score: number; i: number }[] = [];
  rows.forEach((row, i) => {
    const [, name, keywords] = row;
    const nameWords = words(name);
    const keys = keywords ? keywords.split(' ') : [];
    let score = 0;
    for (const w of q) {
      const s = wordScore(w, name, nameWords, keys);
      if (!s) return;
      score += s;
    }
    if (name === phrase) score += 20;
    else if (name.startsWith(phrase)) score += 5;
    scored.push({ row, score, i });
  });
  scored.sort((a, b) => b.score - a.score || a.row[1].length - b.row[1].length || a.i - b.i);
  return scored.slice(0, max).map(({ row }) => hit(row));
}
