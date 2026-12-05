/**
 * Writes `src/ui/glyph-names.json`, the table the glyph picker searches: every emoji with its CLDR
 * name and keywords (emojibase-data), then the symbols of a few Unicode blocks with their
 * character names (the Unicode Character Database). Run with `bun run gen:glyphs`; commit the
 * output.
 *
 * Each row is `[character, name, keywords]`, names and keywords in lower case, keywords joined by
 * spaces ('' for none).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const UCD = 'https://www.unicode.org/Public/16.0.0/ucd/UnicodeData.txt';
const at = (path: string) => new URL(`../${path}`, import.meta.url).pathname;
const OUT = at('src/ui/glyph-names.json');

/** Symbol blocks the picker offers beside emoji. */
const BLOCKS: [string, number, number][] = [
  ['Currency Symbols', 0x20a0, 0x20cf],
  ['Letterlike Symbols', 0x2100, 0x214f],
  ['Arrows', 0x2190, 0x21ff],
  ['Mathematical Operators', 0x2200, 0x22ff],
  ['Miscellaneous Technical', 0x2300, 0x23ff],
  ['Enclosed Alphanumerics', 0x2460, 0x24ff],
  ['Box Drawing', 0x2500, 0x257f],
  ['Block Elements', 0x2580, 0x259f],
  ['Geometric Shapes', 0x25a0, 0x25ff],
  ['Miscellaneous Symbols', 0x2600, 0x26ff],
  ['Dingbats', 0x2700, 0x27bf],
  ['Supplemental Arrows-A', 0x27f0, 0x27ff],
  ['Supplemental Arrows-B', 0x2900, 0x297f],
  ['Miscellaneous Symbols and Arrows', 0x2b00, 0x2bff],
  ['Miscellaneous Symbols and Pictographs', 0x1f300, 0x1f5ff],
  ['Ornamental Dingbats', 0x1f650, 0x1f67f],
  ['Geometric Shapes Extended', 0x1f780, 0x1f7ff],
  ['Supplemental Arrows-C', 0x1f800, 0x1f8ff],
];
/** Symbols, plus the circled and parenthesized numbers of Enclosed Alphanumerics. */
const CATEGORIES = new Set(['So', 'Sm', 'Sc', 'No']);
/** Skin tones (a component, not a glyph of its own). */
const COMPONENT_GROUP = 2;

interface Emoji {
  label: string;
  unicode: string;
  group?: number;
  order?: number;
  tags?: string[];
}

type Row = [string, string, string];

const emojiPath = at('node_modules/emojibase-data/en/compact.json');
const emoji = (JSON.parse(readFileSync(emojiPath, 'utf8')) as Emoji[])
  .filter((e) => e.group !== undefined && e.group !== COMPONENT_GROUP)
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const rows: Row[] = emoji.map((e) => [
  e.unicode,
  e.label.toLowerCase(),
  (e.tags ?? []).filter((t) => !e.label.toLowerCase().includes(t)).join(' '),
]);
/** Code points emoji already cover (alone or with VS16), so a symbol isn't listed twice. */
const taken = new Set(emoji.map((e) => e.unicode.replace(/️/g, '')));

const ucd = await (await fetch(UCD)).text();
const inBlock = (cp: number) => BLOCKS.some(([, lo, hi]) => cp >= lo && cp <= hi);
for (const line of ucd.split('\n')) {
  const [hex, name, category] = line.split(';');
  if (!hex || !name || name.startsWith('<') || !CATEGORIES.has(category ?? '')) continue;
  const cp = Number.parseInt(hex, 16);
  const c = String.fromCodePoint(cp);
  if (!inBlock(cp) || taken.has(c)) continue;
  rows.push([c, name.toLowerCase(), '']);
}

writeFileSync(OUT, `${JSON.stringify(rows).replace(/\],\[/g, '],\n[')}\n`);
console.log(`${rows.length} glyphs (${emoji.length} emoji) → ${OUT}`);
