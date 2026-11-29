import { GHOST_BODY, GHOST_GLYPH_SVG, MARK_SVG, STICKER_SVG, svgUrl } from '@/src/ui/ghost-art';

const parse = (svg: string) => new DOMParser().parseFromString(svg, 'image/svg+xml');

describe('ghost art', () => {
  it.each([
    ['glyph', GHOST_GLYPH_SVG],
    ['sticker', STICKER_SVG],
    ['mark', MARK_SVG],
  ])('draws the %s with the shared silhouette', (_, svg) => {
    const doc = parse(svg);
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.documentElement.tagName.toLowerCase()).toBe('svg');
    expect(svg).toContain(`d="${GHOST_BODY}"`);
  });

  it('lets CSS color the glyph', () => {
    const doc = parse(GHOST_GLYPH_SVG);
    expect(doc.querySelector('.g-body')?.getAttribute('fill')).toBeNull();
    expect(doc.querySelectorAll('.g-body > *')).toHaveLength(3);
    expect(doc.querySelectorAll('.g-face > *')).toHaveLength(3);
  });

  it('makes data URLs', () => {
    expect(svgUrl('<svg/>')).toBe('data:image/svg+xml,%3Csvg%2F%3E');
  });
});
