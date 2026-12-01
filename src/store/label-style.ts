import { color, num } from './button-style';

/** The label's drop shadow. */
export const LABEL_SHADOWS = ['none', 'soft', 'strong'] as const;
export type LabelShadow = (typeof LABEL_SHADOWS)[number];

/** Which side of its button the label sits on. */
export const LABEL_POSITIONS = ['above', 'below'] as const;
export type LabelPosition = (typeof LABEL_POSITIONS)[number];

/** How the label above a tray or pinned button looks. */
export interface LabelStyle {
  show: boolean;
  color: string;
  background: string;
  size: number;
  weight: number;
  radius: number;
  /** A ring around the label, so it stands apart from any background. */
  outline: string;
  outlineWidth: number;
  shadow: LabelShadow;
  /** Blurs what's behind the label (a frosted backdrop). */
  blur: boolean;
  position: LabelPosition;
  /** Distance from the button, in px. */
  gap: number;
  /** Moves the label to the other side when the window edge leaves no room. */
  flip: boolean;
}

export const LABEL_LIMITS = {
  size: [9, 16],
  weight: [400, 800],
  radius: [0, 12],
  outlineWidth: [0, 4],
  gap: [0, 16],
} as const satisfies Record<string, readonly [number, number]>;

/** Midnight ring: a dark pill with a light outline and a soft shadow, readable on any page. */
export const DEFAULT_LABEL_STYLE: LabelStyle = {
  show: true,
  color: '#ffffff',
  background: '#1e1b4bf0',
  size: 11,
  weight: 600,
  radius: 6,
  outline: '#ffffffd9',
  outlineWidth: 1.5,
  shadow: 'soft',
  blur: false,
  position: 'above',
  gap: 3,
  flip: true,
};

/** A stored (possibly old, partial or hand-edited) label style made safe to write into CSS. */
export function normalizeLabel(v: unknown): LabelStyle {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<LabelStyle>;
  const d = DEFAULT_LABEL_STYLE;
  const L = LABEL_LIMITS;
  return {
    show: s.show !== false,
    color: color(s.color, d.color),
    background: color(s.background, d.background),
    size: num(s.size, L.size, d.size),
    weight: Math.round(num(s.weight, L.weight, d.weight) / 100) * 100,
    radius: num(s.radius, L.radius, d.radius),
    outline: color(s.outline, d.outline),
    outlineWidth: num(s.outlineWidth, L.outlineWidth, d.outlineWidth),
    shadow: LABEL_SHADOWS.includes(s.shadow as LabelShadow) ? (s.shadow as LabelShadow) : d.shadow,
    blur: typeof s.blur === 'boolean' ? s.blur : d.blur,
    position: s.position === 'below' ? 'below' : 'above',
    gap: num(s.gap, L.gap, d.gap),
    flip: typeof s.flip === 'boolean' ? s.flip : d.flip,
  };
}

/** The label look before v4.2 (Settings → Actions), which had no outline or shadow. */
const OLD_DEFAULT = {
  show: true,
  color: '#ffffff',
  background: '#1e1b4bdd',
  size: 11,
  weight: 600,
  radius: 6,
};

/**
 * The global label style from stored settings: `ui.labelStyle`, else the label set in Actions
 * before v4.2. An old label the user never changed takes the new default; a changed one keeps its
 * colors and sizes, with the new fields at their defaults.
 */
export function migrateLabel(ui: unknown, oldLabel: unknown): LabelStyle {
  if (ui && typeof ui === 'object') return normalizeLabel(ui);
  if (!oldLabel || typeof oldLabel !== 'object') return DEFAULT_LABEL_STYLE;
  const old = oldLabel as Record<string, unknown>;
  const untouched = Object.entries(OLD_DEFAULT).every(([k, v]) => (old[k] ?? v) === v);
  return untouched ? DEFAULT_LABEL_STYLE : normalizeLabel(old);
}
