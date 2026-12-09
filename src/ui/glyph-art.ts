/**
 * Ghostify's drawn glyphs, in the ghost's style: soft, filled shapes on a 24×24 grid. Each is a
 * stack of layers; `body` layers take the Ghost color (`.g-body`) and `face` layers the Face
 * color (`.g-face`), so the button's look (or a glyph's own colors) recolors them. Plain strings,
 * so content scripts can use them without React.
 */
import type { ArtId } from '../store/glyph';
import { FACE, SHAPE } from './ghost-art';

type Layer = readonly ['body' | 'face', string];
export interface Art {
  /** Its name in the glyph picker. */
  label: string;
  layers: readonly Layer[];
}

/** A rounded rectangle as a path. */
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1-${r} ${r}h-${
    w - 2 * r
  }a${r} ${r} 0 0 1-${r}-${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r}-${r}z`;

/** A five-pointed star centered on (cx, cy). */
function star(cx: number, cy: number, outer: number, inner: number) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${+(cx + r * Math.cos(a)).toFixed(2)} ${+(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join('L')}z`;
}

/** A four-pointed sparkle centered on (x, y), `s` times the mark's sparkle. */
const sparkle = (x: number, y: number, s: number) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6C.6-1.4 1.4-.6 6 0 1.4.6.6 1.4 0 6-.6 1.4-1.4.6-6 0-1.4-.6-.6-1.4 0-6z"/>`;

const RIBBON =
  'M7 3h10a2 2 0 0 1 2 2v15.2a.9.9 0 0 1-1.4.75L12 17.3l-5.6 3.65A.9.9 0 0 1 5 20.2V5a2 2 0 0 1 2-2z';
const SMALL_RIBBON =
  'M5.5 4.5h8a2 2 0 0 1 2 2v14a.9.9 0 0 1-1.4.75L9.5 18l-4.6 3.25A.9.9 0 0 1 3.5 20.5v-14a2 2 0 0 1 2-2z';
const ALMOND = 'M2.4 12C4.9 7.2 8.2 5 12 5s7.1 2.2 9.6 7c-2.5 4.8-5.8 7-9.6 7s-7.1-2.2-9.6-7z';
const CLOCK_TICKS =
  '<circle cx="12" cy="5.1" r=".95"/><circle cx="18.9" cy="12" r=".95"/><circle cx="12" cy="18.9" r=".95"/><circle cx="5.1" cy="12" r=".95"/>';
const ZED = '<path d="M9.2 10.2h5.6v1.5l-3.5 3.9h3.5v1.6H9.2v-1.5l3.5-3.9H9.2z"/>';
const BELLS =
  '<ellipse cx="5.7" cy="5.3" rx="2.7" ry="1.9" transform="rotate(-40 5.7 5.3)"/><ellipse cx="18.3" cy="5.3" rx="2.7" ry="1.9" transform="rotate(40 18.3 5.3)"/>';
const FEET =
  '<rect x="6" y="18.6" width="1.8" height="3.2" rx=".9" transform="rotate(40 6.9 20.2)"/><rect x="16.2" y="18.6" width="1.8" height="3.2" rx=".9" transform="rotate(-40 17.1 20.2)"/>';
/** A chain link, drawn along the x axis (the glyph rotates it). */
const link = (x: number) =>
  `<path fill-rule="evenodd" d="${rr(x, 9, 10, 6, 3)}${rr(x + 2, 11, 6, 2, 1)}"/>`;

export const ART: Record<ArtId, Art> = {
  ghost: {
    label: 'Ghost',
    layers: [
      ['body', SHAPE],
      ['face', FACE],
    ],
  },
  bookmark: {
    label: 'Bookmark',
    layers: [
      ['body', `<path d="${RIBBON}"/>`],
      ['face', `<path d="${star(12, 9.6, 3.3, 1.45)}"/>`],
    ],
  },
  'bookmark-eye': {
    label: 'Bookmark, still shown',
    layers: [
      ['body', `<path d="${SMALL_RIBBON}"/>`],
      ['face', '<circle cx="17.3" cy="7" r="5.7"/>'],
      [
        'body',
        '<path d="M13.3 7c1-1.75 2.35-2.6 4-2.6s3 .85 4 2.6c-1 1.75-2.35 2.6-4 2.6s-3-.85-4-2.6z"/>',
      ],
      ['face', '<circle cx="17.3" cy="7" r="1.4"/>'],
    ],
  },
  later: {
    label: 'Clock',
    layers: [
      ['body', '<circle cx="12" cy="12" r="9.2"/>'],
      [
        'face',
        `${CLOCK_TICKS}<rect x="11" y="6.9" width="2" height="6.1" rx="1"/><rect x="11" y="11" width="5.6" height="2" rx="1" transform="rotate(28 12 12)"/>`,
      ],
    ],
  },
  snooze: {
    label: 'Alarm clock',
    layers: [
      ['body', `${BELLS}${FEET}<circle cx="12" cy="13.6" r="7.3"/>`],
      ['face', ZED],
    ],
  },
  eye: {
    label: 'Eye',
    layers: [
      ['body', `<path d="${ALMOND}"/>`],
      ['face', '<circle cx="12" cy="12" r="3.9"/>'],
      ['body', '<circle cx="13.4" cy="10.6" r="1.15"/>'],
    ],
  },
  inbox: {
    label: 'Inbox',
    layers: [
      [
        'body',
        '<path d="M3 13.6l2.5-7.2A2.1 2.1 0 0 1 7.5 5h9a2.1 2.1 0 0 1 2 1.4l2.5 7.2v4.3A2.1 2.1 0 0 1 18.9 20H5.1A2.1 2.1 0 0 1 3 17.9z"/>',
      ],
      [
        'face',
        '<path d="M7.7 7.1h8.6l1.9 5.6h-3.6a1 1 0 0 0-.9.55l-.45.9a1 1 0 0 1-.9.55h-4.7a1 1 0 0 1-.9-.55l-.45-.9a1 1 0 0 0-.9-.55H5.8z"/>',
      ],
    ],
  },
  queue: {
    label: 'Queue',
    layers: [
      [
        'body',
        `<path d="${rr(2.5, 3.5, 19, 4.6, 2.3)}"/><path d="${rr(2.5, 9.7, 19, 4.6, 2.3)}"/><path d="${rr(2.5, 15.9, 19, 4.6, 2.3)}"/>`,
      ],
      [
        'face',
        '<path d="M5.4 4.5l3.4 1.3-3.4 1.3z"/><rect x="10.6" y="11.1" width="7.6" height="1.8" rx=".9"/><rect x="10.6" y="17.3" width="7.6" height="1.8" rx=".9"/>',
      ],
    ],
  },
  folder: {
    label: 'Folder',
    layers: [
      [
        'body',
        '<path d="M3 6.6A2.1 2.1 0 0 1 5.1 4.5h3.7a1.6 1.6 0 0 1 1.2.55L11.7 7h7.2A2.1 2.1 0 0 1 21 9.1v8.8a2.1 2.1 0 0 1-2.1 2.1H5.1A2.1 2.1 0 0 1 3 17.9z"/>',
      ],
      ['face', '<rect x="3" y="9.3" width="18" height="1.5"/>'],
    ],
  },
  star: {
    label: 'Star',
    layers: [
      [
        'body',
        `<path stroke-linejoin="round" stroke-width="1.6" style="stroke:var(--gb-icon)" d="${star(12, 12.6, 9, 4)}"/>`,
      ],
    ],
  },
  heart: {
    label: 'Heart',
    layers: [
      [
        'body',
        '<path d="M12 20.6l-1.3-1.2C6.1 15.3 3 12.5 3 9.1 3 6.3 5.2 4.1 8 4.1c1.6 0 3 .7 4 1.9 1-1.2 2.4-1.9 4-1.9 2.8 0 5 2.2 5 5 0 3.4-3.1 6.2-7.7 10.3z"/>',
      ],
    ],
  },
  bolt: {
    label: 'Bolt',
    layers: [
      [
        'body',
        '<path d="M13.6 2.6 5.3 13.4a.85.85 0 0 0 .7 1.4h4.7l-1.4 6.5c-.15.75.8 1.2 1.25.55l8.2-10.8a.85.85 0 0 0-.7-1.4h-4.7l1.4-6.5c.15-.75-.8-1.2-1.25-.55z"/>',
      ],
    ],
  },
  check: {
    label: 'Check',
    layers: [
      ['body', '<circle cx="12" cy="12" r="9.2"/>'],
      ['face', '<path d="M7.4 12.4l1.5-1.5 2.3 2.3 4.9-4.9 1.5 1.5-6.4 6.4z"/>'],
    ],
  },
  link: {
    label: 'Link',
    layers: [['body', `<g transform="rotate(-45 12 12)">${link(1.5)}${link(12.5)}</g>`]],
  },
  copy: {
    label: 'Copy',
    layers: [
      [
        'body',
        `<path d="M10.5 3h8A2.5 2.5 0 0 1 21 5.5v8a2.5 2.5 0 0 1-2.5 2.5h-1.9V6.6H8v-1.1A2.5 2.5 0 0 1 10.5 3z"/><path d="${rr(3, 8, 12.4, 13, 2.5)}"/>`,
      ],
      [
        'face',
        '<rect x="5.6" y="12" width="7.2" height="1.6" rx=".8"/><rect x="5.6" y="15.6" width="5" height="1.6" rx=".8"/>',
      ],
    ],
  },
  archive: {
    label: 'Archive',
    layers: [
      [
        'body',
        `<path d="${rr(2.5, 3.5, 19, 5.2, 1.6)}"/><path d="M4 9.9h16v8.1a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18z"/>`,
      ],
      ['face', '<rect x="9.2" y="12.3" width="5.6" height="2" rx="1"/>'],
    ],
  },
  sparkle: {
    label: 'Sparkle',
    layers: [['body', `${sparkle(10.5, 13.5, 1.4)}${sparkle(18.6, 5.6, 0.6)}`]],
  },
};

/** The glyph's layers as SVG groups (classes `g-body` and `g-face`). */
export const artMarkup = (id: ArtId) =>
  ART[id].layers.map(([part, shapes]) => `<g class="g-${part}">${shapes}</g>`).join('');
