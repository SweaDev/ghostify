import { glyphSvg } from '@/src/look/button-look';
import { GHOST_GLYPH_SVG } from '@/src/look/ghost-art';
import { art, char, EMOJI_GHOST, GHOST_GLYPH } from '@/src/store/glyph';

const svg = (markup: string) => {
  const host = document.createElement('div');
  host.innerHTML = markup;
  return host.querySelector('svg') as SVGSVGElement;
};

describe('glyphSvg', () => {
  it('draws the ghost as before, and any drawn glyph in the look’s colors', () => {
    expect(glyphSvg(GHOST_GLYPH)).toBe(GHOST_GLYPH_SVG);
    const eye = svg(glyphSvg(art('eye')));
    expect(eye.querySelector('.g-body')).toBeTruthy();
    expect(eye.getAttribute('style')).toBeNull();
  });

  it('applies a glyph’s own colors', () => {
    const eye = svg(glyphSvg({ ...art('eye'), color: '#ff0000', face: '#00ff0080' }));
    expect(eye.style.getPropertyValue('--gb-icon')).toBe('#ff0000');
    expect(eye.style.getPropertyValue('--gb-face')).toBe('#00ff0080');
    const star = svg(glyphSvg({ ...char('★'), color: '#123456' }));
    expect(star.style.getPropertyValue('--gb-icon')).toBe('#123456');
  });

  it('ignores colors that are not hex', () => {
    const markup = glyphSvg({ ...art('eye'), color: 'red" onload="x' });
    expect(markup).not.toContain('onload');
    expect(svg(markup).getAttribute('style')).toBeNull();
  });

  it('draws a character as escaped text, emoji in an emoji font', () => {
    const lt = svg(glyphSvg(char('<')));
    expect(lt.querySelector('text')?.textContent).toBe('<');
    expect(lt.querySelector('text')?.classList.contains('g-char')).toBe(true);
    expect(glyphSvg(char('<'))).toContain('&lt;');
    expect(glyphSvg(char('"'))).toContain('&quot;');
    expect(glyphSvg(char('&'))).toContain('&amp;');
    const ghost = svg(glyphSvg(EMOJI_GHOST)).querySelector('text');
    expect(ghost?.textContent).toBe('👻');
    expect(ghost?.getAttribute('font-family')).toMatch(/^"Apple Color Emoji"/);
    expect(
      svg(glyphSvg(char('★')))
        .querySelector('text')
        ?.getAttribute('font-family'),
    ).toMatch(/^"Segoe UI Symbol"/);
  });
});
