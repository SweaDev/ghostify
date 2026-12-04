import { color, num } from './button-style';

/** The line around the veil. */
export const VEIL_BORDERS = ['dashed', 'solid', 'dotted', 'none'] as const;
export type VeilBorder = (typeof VEIL_BORDERS)[number];

/** The veil's outer shadow (a glow around the post). */
export const VEIL_SHADOWS = ['none', 'soft', 'strong'] as const;
export type VeilShadow = (typeof VEIL_SHADOWS)[number];

/** How the Show hidden veil over a hidden post looks. */
export interface VeilStyle {
  /** The tint laid over the post. */
  color: string;
  /** How strong the tint is, in %. */
  opacity: number;
  /** How much the post behind is blurred, in px. */
  blur: number;
  /** How much colour the post behind keeps, in % (100: all of it). */
  saturation: number;
  border: string;
  borderWidth: number;
  borderStyle: VeilBorder;
  radius: number;
  shadow: VeilShadow;
  shadowColor: string;
}

export const VEIL_LIMITS = {
  opacity: [0, 60],
  blur: [0, 20],
  saturation: [0, 100],
  borderWidth: [0, 4],
  radius: [0, 16],
} as const satisfies Record<string, readonly [number, number]>;

/** Violet mist: the veil's look before it could be changed. */
export const DEFAULT_VEIL_STYLE: VeilStyle = {
  color: '#7c5cff',
  opacity: 12,
  blur: 6,
  saturation: 60,
  border: '#7c5cffcc',
  borderWidth: 1,
  borderStyle: 'dashed',
  radius: 6,
  shadow: 'none',
  shadowColor: '#1e1b4b',
};

/** A stored (possibly old, partial or hand-edited) veil style made safe to write into CSS. */
export function normalizeVeil(v: unknown): VeilStyle {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<VeilStyle>;
  const d = DEFAULT_VEIL_STYLE;
  const L = VEIL_LIMITS;
  return {
    color: color(s.color, d.color),
    opacity: num(s.opacity, L.opacity, d.opacity),
    blur: num(s.blur, L.blur, d.blur),
    saturation: num(s.saturation, L.saturation, d.saturation),
    border: color(s.border, d.border),
    borderWidth: num(s.borderWidth, L.borderWidth, d.borderWidth),
    borderStyle: VEIL_BORDERS.includes(s.borderStyle as VeilBorder)
      ? (s.borderStyle as VeilBorder)
      : d.borderStyle,
    radius: num(s.radius, L.radius, d.radius),
    shadow: VEIL_SHADOWS.includes(s.shadow as VeilShadow) ? (s.shadow as VeilShadow) : d.shadow,
    shadowColor: color(s.shadowColor, d.shadowColor),
  };
}
