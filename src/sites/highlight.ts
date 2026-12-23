import type { ButtonPlacement } from '../store/settings';
import {
  DEFAULT_VEIL_STYLE,
  type VeilLook,
  type VeilShadow,
  type VeilStyle,
} from '../store/veil-style';
import { coloredGlyphSvg, svgUrl } from '../ui/ghost-art';

/** The white ghost that leads every veil label, so it's clear Ghostify drew it. */
const LABEL_GLYPH = svgUrl(coloredGlyphSvg('#fff', '#7c5cff'));

/** The veil's outer shadows, in its shadow colour. */
const VEIL_SHADOW: Record<VeilShadow, (c: string) => string> = {
  none: () => 'none',
  soft: (c) => `0 2px 10px color-mix(in srgb, ${c} 35%, transparent)`,
  strong: (c) =>
    `0 6px 24px color-mix(in srgb, ${c} 60%, transparent), 0 0 0 1px color-mix(in srgb, ${c} 30%, transparent)`,
};

/** What a veil does to what is behind it, as a CSS filter. */
export const veilFilter = (v: VeilLook): string =>
  [v.blur ? `blur(${v.blur}px)` : '', v.saturation < 100 ? `saturate(${v.saturation}%)` : '']
    .filter(Boolean)
    .join(' ') || 'none';

/**
 * The `--gv-*` custom properties for a (normalized) veil style. Media Veil's box filters nothing:
 * the post's pictures and videos are filtered themselves, so its text stays sharp.
 */
export function veilVars(v: VeilLook & Partial<VeilStyle>): Record<`--gv-${string}`, string> {
  return {
    '--gv-tint': `color-mix(in srgb, ${v.color} ${v.opacity}%, transparent)`,
    '--gv-filter': v.mode === 'media' ? 'none' : veilFilter(v),
    '--gv-border':
      v.borderWidth && v.borderStyle !== 'none'
        ? `${v.borderWidth}px ${v.borderStyle} ${v.border}`
        : 'none',
    '--gv-radius': `${v.radius}px`,
    '--gv-shadow': VEIL_SHADOW[v.shadow](v.shadowColor),
  };
}

/**
 * Box styles for the "Ghostified" veil (Ghostify's own UX; page outlines while grabbing use
 * feedgrab's highlighter). Each box fills the layer feedgrab's `overlayItem` puts in its item. Its
 * look comes from `--gv-*` custom properties (see `veilVars`), by default the default veil's.
 */
export const HIGHLIGHT_CSS = `
.hl { position: absolute; inset: 0; box-sizing: border-box; border-radius: 6px; pointer-events: none; }
.hl.ghost {
  ${Object.entries(veilVars(DEFAULT_VEIL_STYLE))
    .map(([k, v]) => `${k}: ${v};`)
    .join(' ')}
  border: var(--gv-border); background: var(--gv-tint);
  border-radius: var(--gv-radius); box-shadow: var(--gv-shadow);
  backdrop-filter: var(--gv-filter); -webkit-backdrop-filter: var(--gv-filter);
}
.hl-label {
  position: absolute; top: 6px; left: 6px; display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 8px 3px 6px; border-radius: 999px;
  font: 600 11px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; color: #fff; background: #7c5cff;
  box-shadow: 0 2px 6px rgba(30, 27, 75, 0.3);
}
/* A veil's undo label lines up with its button's outer edge, so it stays inside the post. */
.undo-end .lbl { left: auto; right: 0; transform: none; }
.undo-start .lbl { left: 0; transform: none; }
.hl.ghost .hl-label::before {
  content: ""; width: 13px; height: 13px; flex: none;
  background: url("${LABEL_GLYPH}") center / contain no-repeat;
}
`;

/** The class that lines a veil's undo label up with its button's edge nearest the post's side. */
export const undoSide = (p: ButtonPlacement) =>
  p.corner.endsWith('right') ? 'undo-end' : 'undo-start';
