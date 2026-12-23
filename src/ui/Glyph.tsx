import { useSyncExternalStore } from 'react';
import { glyphSvg } from '../look/button-look';
import {
  type ButtonGlyph,
  GHOST_GLYPH,
  type Glyph as GlyphValue,
  resolveGlyph,
} from '../store/glyph';
import { getSettings, type Settings, watchSettings } from '../store/settings';
import { GhostIcon } from './GhostIcon';

/** The ghost button's glyph, shared by every `Glyph` on a page (one settings watch for all). */
let look: ButtonGlyph = GHOST_GLYPH;
const subs = new Set<() => void>();
let unwatch: (() => void) | undefined;
const publish = (s: Settings) => {
  look = s.ui.buttonStyle.glyph;
  for (const f of subs) f();
};
function subscribe(f: () => void) {
  subs.add(f);
  if (!unwatch) {
    unwatch = watchSettings(publish);
    void getSettings().then(publish);
  }
  return () => {
    subs.delete(f);
    if (subs.size) return;
    unwatch?.();
    unwatch = undefined;
  };
}

/** The global ghost button glyph, which `button` glyphs show in the app. */
export const useButtonGlyph = () => useSyncExternalStore(subscribe, () => look);

/**
 * An action's or tab's glyph in the app, sized like an icon (`size-*`): drawn in `currentColor`
 * with a surface-colored face (`theme.css`), or in its own colors. Ghostify's ghost stays the
 * colored sticker the app already shows.
 */
export function Glyph({ glyph, className = '' }: { glyph: GlyphValue; className?: string }) {
  const g = resolveGlyph(glyph, useButtonGlyph());
  if (g.kind === 'art' && g.id === 'ghost' && !g.color && !g.face)
    return <GhostIcon className={className} />;
  return (
    <span
      aria-hidden="true"
      className={`glyph inline-block shrink-0 ${className}`}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: glyphSvg escapes a character glyph
      dangerouslySetInnerHTML={{ __html: glyphSvg(g) }}
    />
  );
}
