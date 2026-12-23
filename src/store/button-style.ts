import { type ButtonGlyph, EMOJI_GHOST, GHOST_GLYPH, isHex, normalizeGlyph } from './glyph';

/** Hover animations (played while the button is shown); see `src/look/button-motion.ts`. */
export const HOVER_MOTIONS = ['none', 'pulse', 'spin'] as const;
/** Click animations (played when an item is ghostified). */
export const CLICK_MOTIONS = ['none', 'poof', 'squash'] as const;
export type HoverMotion = (typeof HOVER_MOTIONS)[number];
export type ClickMotion = (typeof CLICK_MOTIONS)[number];

/** A box shadow. `color` is `#rrggbb` or `#rrggbbaa`; a transparent color turns it off. */
export interface Shadow {
  color: string;
  blur: number;
  y: number;
}

/** How the floating ghost button looks; its structure (a glyph on a tile) never changes. */
export interface ButtonStyle {
  /** Its own glyph; tray buttons, pins and tabs may use it too (`button`). */
  glyph: ButtonGlyph;
  /** Width and height in px. */
  size: number;
  /** Opacity while not hovered (hover shows it fully). */
  opacity: number;
  /** Corner radius in % of the size (50 = circle). */
  radius: number;
  fill: string;
  /** Second gradient color, used when `gradient` is on. */
  fill2: string;
  gradient: boolean;
  /** Gradient angle in degrees. */
  angle: number;
  border: string;
  borderWidth: number;
  /** The ghost's color. */
  icon: string;
  /** Eyes and mouth. */
  face: string;
  outer: Shadow;
  inner: Shadow;
  /** Ring and glow on hover. */
  glow: string;
  hover: HoverMotion;
  click: ClickMotion;
  /** The item mist: the item glows while the button is hovered and fades when ghostified. */
  aura: boolean;
}

export const LIMITS = {
  size: [24, 56],
  opacity: [0.3, 1],
  radius: [0, 50],
  angle: [0, 360],
  borderWidth: [0, 4],
  blur: [0, 40],
  y: [-12, 12],
} as const satisfies Record<string, readonly [number, number]>;

export const DEFAULT_BUTTON_STYLE: ButtonStyle = {
  glyph: GHOST_GLYPH,
  size: 36,
  opacity: 1,
  radius: 50,
  fill: '#7c5cff',
  fill2: '#3b82f6',
  gradient: true,
  angle: 135,
  border: '#ffffff40',
  borderWidth: 1,
  icon: '#ffffff',
  face: '#1e1b4b',
  outer: { color: '#4c34c859', blur: 18, y: 6 },
  inner: { color: '#ffffff33', blur: 4, y: 2 },
  glow: '#7c5cff',
  hover: 'none',
  click: 'none',
  aura: true,
};

/** A stored color if it is `#rrggbb(aa)` (lowercased), else the fallback. */
export const color = (v: unknown, fallback: string) => (isHex(v) ? v.toLowerCase() : fallback);

export const num = (v: unknown, [min, max]: readonly [number, number], fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

/** A stored value if it is one of `list`, else the fallback. */
export const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

const shadow = (v: Partial<Shadow> | undefined, d: Shadow): Shadow => ({
  color: color(v?.color, d.color),
  blur: num(v?.blur, LIMITS.blur, d.blur),
  y: num(v?.y, LIMITS.y, d.y),
});

/**
 * A stored (possibly old, partial or hand-edited) style made safe to use: unknown colors fall
 * back to the default and numbers are clamped. The content script writes these into CSS.
 */
export function normalizeStyle(v: unknown): ButtonStyle {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<ButtonStyle>;
  const d = DEFAULT_BUTTON_STYLE;
  return {
    // Before 5.6 the glyph was 'ghost' or 'emoji'.
    glyph: (s.glyph as unknown) === 'emoji' ? EMOJI_GHOST : normalizeGlyph(s.glyph, d.glyph),
    size: Math.round(num(s.size, LIMITS.size, d.size)),
    opacity: num(s.opacity, LIMITS.opacity, d.opacity),
    radius: num(s.radius, LIMITS.radius, d.radius),
    fill: color(s.fill, d.fill),
    fill2: color(s.fill2, d.fill2),
    gradient: typeof s.gradient === 'boolean' ? s.gradient : d.gradient,
    angle: num(s.angle, LIMITS.angle, d.angle),
    border: color(s.border, d.border),
    borderWidth: num(s.borderWidth, LIMITS.borderWidth, d.borderWidth),
    icon: color(s.icon, d.icon),
    face: color(s.face, d.face),
    outer: shadow(s.outer, d.outer),
    inner: shadow(s.inner, d.inner),
    glow: color(s.glow, d.glow),
    hover: oneOf(s.hover, HOVER_MOTIONS, d.hover),
    click: oneOf(s.click, CLICK_MOTIONS, d.click),
    aura: typeof s.aura === 'boolean' ? s.aura : d.aura,
  };
}
