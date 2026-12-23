import { GHOST_GLYPH_SVG } from '@/src/look/ghost-art';
import { ART, artMarkup } from '@/src/look/glyph-art';
import { ART_IDS } from '@/src/store/glyph';

const parse = (inner: string) =>
  new DOMParser().parseFromString(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${inner}</svg>`,
    'image/svg+xml',
  );

describe('glyph art', () => {
  it('draws every glyph with a name and body shapes CSS can color', () => {
    const labels = new Set<string>();
    for (const id of ART_IDS) {
      const art = ART[id];
      expect(art.label).toBeTruthy();
      labels.add(art.label);
      const doc = parse(artMarkup(id));
      expect(doc.querySelector('parsererror')).toBeNull();
      expect(doc.querySelector('.g-body > *')).toBeTruthy();
      // Colors come from CSS, never from the art.
      expect(artMarkup(id)).not.toMatch(/\bfill="#/);
    }
    expect(labels.size).toBe(ART_IDS.length);
  });

  it('keeps the ghost as it was', () => {
    expect(GHOST_GLYPH_SVG).toContain(artMarkup('ghost'));
  });

  it('gives Bookmark only the bookmark with an eye at its top right', () => {
    const doc = parse(artMarkup('bookmark-eye'));
    const badge = doc.querySelector('.g-face circle');
    expect(Number(badge?.getAttribute('cx'))).toBeGreaterThan(12);
    expect(Number(badge?.getAttribute('cy'))).toBeLessThan(12);
  });
});
