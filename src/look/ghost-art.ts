/**
 * Ghostify's ghost, drawn once and shared by the extension icon, the in-app logo and the ghost
 * button. Plain strings, so content scripts and the icon script can use them without React.
 */

/**
 * The ghost's silhouette on a 24×24 grid: a round head, one arm waving, the other at rest, and a
 * wispy tail that curls up on the right.
 */
export const GHOST_BODY =
  'M5.5 9.5A6.5 6.5 0 0 1 18.5 9.5C18.5 13 17.6 15.2 18 17.4C18.4 19.2 19.9 19.9 20.6 19.1C20.8 21.5 17.9 22.4 15.5 21.1C13 19.8 11 21.6 8.5 20.6C6.2 19.7 5.5 16.2 5.5 13Z';
const ARMS =
  '<ellipse cx="4.4" cy="10.6" rx="1.15" ry="2.1" transform="rotate(-38 4.4 10.6)"/><ellipse cx="19.3" cy="13.4" rx="1.05" ry="1.8" transform="rotate(28 19.3 13.4)"/>';
/** Arms under the body, so an outline only shows where an arm leaves it. */
export const SHAPE = `${ARMS}<path d="${GHOST_BODY}"/>`;

export const FACE =
  '<ellipse cx="9.8" cy="9.4" rx="1.2" ry="1.65"/><ellipse cx="14.2" cy="9.4" rx="1.2" ry="1.65"/><path d="M9.6 12.4Q12 15.6 14.4 12.4Q12 13.5 9.6 12.4Z"/>';
const SHINE = '<circle cx="10.2" cy="8.7" r=".45"/><circle cx="14.6" cy="8.7" r=".45"/>';
const BLUSH =
  '<ellipse cx="7.6" cy="11.8" rx="1.05" ry=".6"/><ellipse cx="16.4" cy="11.8" rx="1.05" ry=".6"/>';

/**
 * The ghost button's glyph: flat shapes whose colors come from CSS (`.g-body`, `.g-face`), so
 * the button can recolor it.
 */
export const GHOST_GLYPH_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><g class="g-body">${SHAPE}</g><g class="g-face">${FACE}</g></svg>`;

/** The glyph in fixed colors, as a standalone SVG (e.g. for a CSS background). */
export const coloredGlyphSvg = (body: string, face: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g fill="${body}">${SHAPE}</g><g fill="${face}">${FACE}</g></svg>`;

/** An ×, for the ghost button while its tray is open (its click only closes the tray). */
export const CLOSE_GLYPH_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';

/** Color-emoji fonts in platform order, so 👻 renders the same as elsewhere on the OS. */
export const EMOJI_FONT =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';

/** Symbol fonts first, so a symbol that also has an emoji form (✔, ☀) keeps its text form. */
export const SYMBOL_FONT =
  '"Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", "Apple Symbols", system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';

/** Characters shown as emoji: those that are by default, or that ask to be (VS16). */
const EMOJI = /\p{Emoji_Presentation}|\ufe0f/u;
const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escapeXml = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);

/**
 * One character as a glyph, escaped (it is user input); `attrs` go on the `<svg>`. Emoji keep their colors; other symbols
 * are filled by CSS (`.g-char`), so the button can recolor them.
 */
export const charGlyphSvg = (c: string, attrs = '') =>
  `<svg viewBox="0 0 24 24" overflow="visible" aria-hidden="true"${attrs}><text class="g-char" x="12" y="12" font-size="20" text-anchor="middle" dominant-baseline="central" font-family='${
    EMOJI.test(c) ? EMOJI_FONT : SYMBOL_FONT
  }'>${escapeXml(c)}</text></svg>`;

/** A full-color ghost with a soft outline, readable on light and dark backgrounds. */
export const STICKER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e4dcff"/></linearGradient></defs><g fill="url(#b)" stroke="#8b6dff" stroke-width=".9" stroke-linejoin="round">${SHAPE}</g><g fill="#f9a8d4" opacity=".85">${BLUSH}</g><g fill="#1e1b4b">${FACE}</g><g fill="#fff">${SHINE}</g></svg>`;

const SPARKLE = 'M0-6C.6-1.4 1.4-.6 6 0 1.4.6.6 1.4 0 6-.6 1.4-1.4.6-6 0-1.4-.6-.6-1.4 0-6z';

/**
 * The Ghostify mark: a friendly waving ghost on a glowing violet-to-blue tile. Fixed (not themeable); it is the
 * extension icon (`scripts/render-icon.ts` renders `assets/icon.png` from it) and the app logo.
 */
export const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 128 128"><defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b18cff"/><stop offset=".5" stop-color="#7c5cff"/><stop offset="1" stop-color="#2f6bf0"/></linearGradient><radialGradient id="h" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e2d9ff"/></linearGradient><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation=".7"/><feOffset dy=".9" result="o"/><feFlood flood-color="#1e0b5c" flood-opacity=".5"/><feComposite in2="o" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect x="4" y="4" width="120" height="120" rx="30" fill="url(#t)"/><circle cx="64" cy="58" r="56" fill="url(#h)"/><path d="M34 4h60a30 30 0 0 1 30 30v6C98 30 30 30 4 40v-6A30 30 0 0 1 34 4z" fill="url(#g)"/><rect x="5" y="5" width="118" height="118" rx="29" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2"/><g transform="translate(8.8 9) scale(4.6)"><g filter="url(#s)" fill="url(#b)">${SHAPE}</g><g fill="#f9a8d4" opacity=".85">${BLUSH}</g><g fill="#1e1b4b">${FACE}</g><g fill="#fff">${SHINE}</g></g><g fill="#fff"><path transform="translate(108 22) scale(1.1)" d="${SPARKLE}"/><path transform="translate(19 108) scale(.75)" d="${SPARKLE}" opacity=".85"/></g></svg>`;

/** Bigger eyes for the small mark, so they stay two dots at 16 px. */
const BIG_EYES =
  '<ellipse cx="9.8" cy="9.4" rx="1.4" ry="1.85"/><ellipse cx="14.2" cy="9.4" rx="1.4" ry="1.85"/>';
const MOUTH = '<path d="M9.6 12.4Q12 15.6 14.4 12.4Q12 13.5 9.6 12.4Z"/>';

/**
 * The mark tuned for the browser toolbar (16 and 32 px): the same tile and waving ghost, but
 * full-bleed without gloss or sparkles, a deeper tile, a larger outlined ghost and bigger eyes.
 * `detail` keeps the blush and eye shine, which only show from 32 px.
 */
export const smallMarkSvg = (detail: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a74ff"/><stop offset=".5" stop-color="#6d4cf5"/><stop offset="1" stop-color="#2f62e8"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#t)"/><g transform="translate(-.3 -5.2) scale(5.45)"><g fill="#fff" stroke="#24126e" stroke-width=".55" stroke-linejoin="round">${SHAPE}</g><path d="${GHOST_BODY}" fill="#fff"/>${detail ? `<g fill="#f9a8d4">${BLUSH}</g>` : ''}<g fill="#1e1b4b">${BIG_EYES}${MOUTH}</g>${detail ? `<g fill="#fff">${SHINE}</g>` : ''}</g></svg>`;

/** `src` for an `<img>` of an SVG string. */
export const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
