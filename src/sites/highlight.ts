import type { ButtonPlacement } from '../store/settings';
import type { VeilShadow, VeilStyle } from '../store/veil-style';
import { coloredGlyphSvg, svgUrl } from '../ui/ghost-art';

/** The white ghost that leads every veil label, so it's clear Ghostify drew it. */
const LABEL_GLYPH = svgUrl(coloredGlyphSvg('#fff', '#7c5cff'));

/**
 * Box styles for the "Ghostified" veil (Ghostify's own UX; page outlines while grabbing use
 * feedgrab's highlighter). Each box fills the layer feedgrab's `overlayItem` puts in its item. Its
 * look comes from `--gv-*` custom properties (see `veilVars`); unset, it is the default look.
 */
export const HIGHLIGHT_CSS = `
.hl { position: absolute; inset: 0; box-sizing: border-box; border-radius: 6px; pointer-events: none; }
.hl.ghost {
  border: var(--gv-border, 1px dashed rgba(124, 92, 255, 0.8));
  background: var(--gv-tint, rgba(124, 92, 255, 0.12));
  border-radius: var(--gv-radius, 6px); box-shadow: var(--gv-shadow, none);
  backdrop-filter: var(--gv-filter, blur(6px) saturate(0.6));
  -webkit-backdrop-filter: var(--gv-filter, blur(6px) saturate(0.6));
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

/** The veil's outer shadows, in its shadow colour. */
const VEIL_SHADOW: Record<VeilShadow, (c: string) => string> = {
  none: () => 'none',
  soft: (c) => `0 2px 10px color-mix(in srgb, ${c} 35%, transparent)`,
  strong: (c) =>
    `0 6px 24px color-mix(in srgb, ${c} 60%, transparent), 0 0 0 1px color-mix(in srgb, ${c} 30%, transparent)`,
};

/** The `--gv-*` custom properties for a (normalized) veil style. */
export function veilVars(v: VeilStyle): Record<`--gv-${string}`, string> {
  const filter = [
    v.blur ? `blur(${v.blur}px)` : '',
    v.saturation < 100 ? `saturate(${v.saturation}%)` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    '--gv-tint': `color-mix(in srgb, ${v.color} ${v.opacity}%, transparent)`,
    '--gv-filter': filter || 'none',
    '--gv-border':
      v.borderWidth && v.borderStyle !== 'none'
        ? `${v.borderWidth}px ${v.borderStyle} ${v.border}`
        : 'none',
    '--gv-radius': `${v.radius}px`,
    '--gv-shadow': VEIL_SHADOW[v.shadow](v.shadowColor),
  };
}

/** The class that lines a veil's undo label up with its button's edge nearest the post's side. */
export const undoSide = (p: ButtonPlacement) =>
  p.corner.endsWith('right') ? 'undo-end' : 'undo-start';
