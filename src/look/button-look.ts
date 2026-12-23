import type { ButtonStyle } from '../store/button-style';
import { type ButtonGlyph, isHex } from '../store/glyph';
import type { LabelShadow, LabelStyle } from '../store/label-style';
import { MOTION_CSS } from './button-motion';
import { charGlyphSvg } from './ghost-art';
import { artMarkup } from './glyph-art';

/**
 * The ghost button's look, for an element with class `gb` holding a glyph. Every customizable
 * value comes from a `--gb-*` custom property (see `styleVars`), so the page button and the
 * Settings preview share these rules, along with the animations of `button-motion.ts`.
 */
export const BUTTON_CSS = `
.gb {
  box-sizing: border-box; width: var(--gb-size); height: var(--gb-size); padding: var(--gb-pad);
  margin: 0; border: var(--gb-border); border-radius: var(--gb-radius); background: var(--gb-bg);
  box-shadow: var(--gb-shadow); opacity: var(--gb-opacity); cursor: pointer;
  transition: scale .15s ease, box-shadow .15s ease, opacity .15s ease;
}
.gb:hover, .gb:focus-visible {
  opacity: 1; scale: 1.12;
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--gb-glow) 30%, transparent),
    0 6px 24px color-mix(in srgb, var(--gb-glow) 65%, transparent), var(--gb-shadow);
}
.gb:focus-visible { outline: 2px solid var(--gb-glow); outline-offset: 2px; }
.gb svg {
  width: 100%; height: 100%; display: block; overflow: visible;
  filter: drop-shadow(0 1px 1px rgba(30, 27, 75, .35));
}
.gb .g-body { fill: var(--gb-icon); }
.gb .g-face { fill: var(--gb-face); }
.gb .g-char { fill: var(--gb-icon); }
.gb.close {
  background: #f4f4f5; border: 1px solid #d4d4d8; color: #3f3f46; opacity: 1;
  box-shadow: 0 2px 8px rgba(0, 0, 0, .25);
}
.gb.close svg { filter: none; }
${MOTION_CSS}`;

/** The `--gb-*` custom properties for a (normalized) style. */
export function styleVars(s: ButtonStyle): Record<`--gb-${string}`, string> {
  const shadow = (inset: string, x: ButtonStyle['outer']) =>
    `${inset}0 ${x.y}px ${x.blur}px ${x.color}`;
  return {
    '--gb-size': `${s.size}px`,
    '--gb-pad': `${Math.round(s.size * 0.16)}px`,
    '--gb-radius': `${s.radius}%`,
    '--gb-bg': s.gradient ? `linear-gradient(${s.angle}deg, ${s.fill}, ${s.fill2})` : s.fill,
    '--gb-border': s.borderWidth ? `${s.borderWidth}px solid ${s.border}` : 'none',
    '--gb-shadow': `${shadow('', s.outer)}, ${shadow('inset ', s.inner)}`,
    '--gb-opacity': `${s.opacity}`,
    '--gb-icon': s.icon,
    '--gb-face': s.face,
    '--gb-glow': s.glow,
  };
}

/** The classes that pick a style's animations. */
export const motionClasses = (s: ButtonStyle) => `hv-${s.hover} ck-${s.click}`;

/** A glyph's own colors, as custom properties on its `<svg>` (only valid hex colors). */
function colorAttrs(color?: string, face?: string) {
  const vars = [isHex(color) && `--gb-icon:${color}`, isHex(face) && `--gb-face:${face}`].filter(
    Boolean,
  );
  return vars.length ? ` style="${vars.join(';')}"` : '';
}

/**
 * A glyph's SVG markup: a drawn glyph colored by the look (`--gb-icon`, `--gb-face`) unless it
 * has colors of its own, or an escaped character.
 */
export const glyphSvg = (g: ButtonGlyph) =>
  g.kind === 'char'
    ? charGlyphSvg(g.char, colorAttrs(g.color))
    : `<svg viewBox="0 0 24 24" aria-hidden="true"${colorAttrs(g.color, g.face)}>${artMarkup(g.id)}</svg>`;

/** The minimum gap the button, its tray and labels keep from the viewport edge. */
export const EDGE = 8;

/**
 * A tray button and its label: `.slot` holds a `.lbl` and a `.gb`. The label floats above the
 * button (below with `.below`), so every button keeps the same spacing. It shows only for the
 * hovered button or the one `label-reveal` marks (`.show`: hovered, keyboard-focused or tapped);
 * a tapped button is also selected (`.sel`). The label's look comes from the `--lb-*` custom
 * properties (see `labelVars`).
 */
export const LABEL_CSS = `
.slot { position: relative; display: inline-flex; }
.lbl {
  position: absolute; left: 50%; bottom: calc(100% + var(--lb-gap, 3px)); z-index: 1;
  transform: translateX(-50%); visibility: hidden; opacity: 0; transition: opacity .12s;
  max-width: 12em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  padding: 1px 6px; border-radius: var(--lb-radius); color: var(--lb-color);
  background: var(--lb-bg); font: var(--lb-weight) var(--lb-size)/1.35 system-ui, -apple-system,
    "Segoe UI", sans-serif; pointer-events: none;
  box-shadow: 0 0 0 var(--lb-outline-w, 0) var(--lb-outline, transparent), var(--lb-shadow, 0 0 #0000);
  -webkit-backdrop-filter: var(--lb-blur, none); backdrop-filter: var(--lb-blur, none);
}
.slot.show .lbl, .slot:hover .lbl { visibility: visible; opacity: 1; }
.slot.sel .gb { outline: 2px solid var(--gb-glow); outline-offset: 2px; }
.below .lbl, .slot.below .lbl { bottom: auto; top: calc(100% + var(--lb-gap, 3px)); }
.nolabels .lbl { display: none; }
@media (prefers-reduced-motion: reduce) { .lbl { transition: none; } }`;

/** Room a label takes beside its button (its height and distance), in px. */
export const labelRoom = (l: LabelStyle) => l.size * 1.35 + 2 + l.outlineWidth + l.gap;

/**
 * Whether a button's label goes below it: its chosen side, unless `flip` is on and the window
 * edge leaves no room there (then the other side). `top` and `size` are the button's, in px.
 */
export function labelBelow(l: LabelStyle, top: number, size: number, viewport: number): boolean {
  const room = labelRoom(l);
  if (l.position === 'below')
    return !(l.flip && top + size + room > viewport - EDGE && top - room >= EDGE);
  return l.flip && top - room < EDGE;
}

/** The label's drop shadows (an empty shadow for none, so it can follow the outline ring). */
const LABEL_SHADOW: Record<LabelShadow, string> = {
  none: '0 0 #0000',
  soft: '0 2px 6px rgba(0, 0, 0, 0.28)',
  strong: '0 3px 12px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(0, 0, 0, 0.25)',
};

/** The `--lb-*` custom properties for a (normalized) label style. */
export function labelVars(l: LabelStyle): Record<`--lb-${string}`, string> {
  return {
    '--lb-color': l.color,
    '--lb-bg': l.background,
    '--lb-size': `${l.size}px`,
    '--lb-weight': `${l.weight}`,
    '--lb-radius': `${l.radius}px`,
    '--lb-outline': l.outline,
    '--lb-outline-w': `${l.outlineWidth}px`,
    '--lb-shadow': LABEL_SHADOW[l.shadow],
    '--lb-blur': l.blur ? 'blur(8px) saturate(1.4)' : 'none',
    '--lb-gap': `${l.gap}px`,
  };
}
