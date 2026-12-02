import { coloredGlyphSvg, svgUrl } from '../ui/ghost-art';

/** The white ghost that leads every veil label, so it's clear Ghostify drew it. */
const LABEL_GLYPH = svgUrl(coloredGlyphSvg('#fff', '#7c5cff'));

/**
 * Box styles for the "Ghostified" veil (Ghostify's own UX; page outlines while grabbing use
 * feedgrab's highlighter). Each box fills the layer feedgrab's `overlayItem` puts in its item.
 */
export const HIGHLIGHT_CSS = `
.hl { position: absolute; inset: 0; box-sizing: border-box; border-radius: 6px; pointer-events: none; }
.hl.ghost {
  outline: 1px dashed rgba(124, 92, 255, 0.8); background: rgba(124, 92, 255, 0.12);
  backdrop-filter: blur(6px) saturate(0.6); -webkit-backdrop-filter: blur(6px) saturate(0.6);
}
.hl-label {
  position: absolute; top: 6px; left: 6px; display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 8px 3px 6px; border-radius: 999px;
  font: 600 11px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; color: #fff; background: #7c5cff;
  box-shadow: 0 2px 6px rgba(30, 27, 75, 0.3);
}
.hl.ghost .hl-label::before {
  content: ""; width: 13px; height: 13px; flex: none;
  background: url("${LABEL_GLYPH}") center / contain no-repeat;
}
`;
