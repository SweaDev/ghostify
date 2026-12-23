import { isPicking, onPicking, setPicking, veil } from '@/src/feed/reveal';
import { HIGHLIGHT_CSS, veilFilter, veilVars } from '@/src/sites/highlight';
import { DEFAULT_BUTTON_STYLE } from '@/src/store/button-style';
import { art, BUTTON, EMOJI_GHOST } from '@/src/store/glyph';
import { DEFAULT_LABEL_STYLE } from '@/src/store/label-style';
import { DEFAULT_VEIL_STYLE } from '@/src/store/veil-style';
import { glyphSvg } from '@/src/ui/button-look';

function setup() {
  document.body.innerHTML = '<article id="a">A post</article><article id="b">B post</article>';
  const [a, b] = [...document.querySelectorAll('article')] as [HTMLElement, HTMLElement];
  return { a, b };
}
const rootOf = (el: Element) =>
  el.querySelector('[data-ghostify-veil]')?.shadowRoot as ShadowRoot | undefined;
const slotOf = (el: Element) => rootOf(el)?.querySelector<HTMLElement>('.slot');

describe('veil', () => {
  it('covers each item in its own layer, labelled with its list', () => {
    const { a, b } = setup();
    const v = veil(document);
    v.set([{ el: a, list: 'Later' }, { el: b }]);
    expect(rootOf(a)?.querySelector('.hl-label')?.textContent).toBe('Later');
    expect(rootOf(b)?.querySelector('.hl-label')?.textContent).toBe('Ghostified');
    expect(slotOf(a)).toBeFalsy();
    // The item is the layer's containing block while veiled, and as it was after.
    expect(a.style.position).toBe('relative');
    v.set([{ el: b }]);
    expect(rootOf(a)).toBeUndefined();
    expect(a.hasAttribute('style')).toBe(false);
    v.destroy();
    expect(document.querySelector('[data-ghostify-veil]')).toBeNull();
  });

  it('puts the undo button at the ghost button corner, inside the layer', () => {
    const { a } = setup();
    const onClick = vi.fn();
    const v = veil(document, {
      placement: { corner: 'bottom-left', vertical: 20, horizontal: 12 },
    });
    v.set([{ el: a, list: 'Snoozed', undo: { label: 'Snoozed', onClick } }], { labelled: false });
    const slot = slotOf(a) as HTMLElement;
    expect(rootOf(a)?.querySelector('.hl-label')).toBeNull();
    expect(slot.style.getPropertyValue('bottom')).toBe('20px');
    expect(slot.style.getPropertyValue('left')).toBe('12px');
    expect(slot.style.getPropertyValue('top')).toBe('');
    expect(slot.classList.contains('show')).toBe(true);
    // Its label lines up with the button's left edge, inside the post.
    expect(slot.classList.contains('undo-start')).toBe(true);
    expect(slot.textContent).toBe('Snoozed');
    expect(slot.querySelector('button')?.getAttribute('aria-label')).toBe('Snoozed: click to undo');
    v.destroy();
  });

  it('draws the undo button with its list’s glyph, the look’s for the ghost button’s', () => {
    const { a, b } = setup();
    const v = veil(document, { style: { ...DEFAULT_BUTTON_STYLE, glyph: EMOJI_GHOST } });
    const onClick = () => {};
    v.set(
      [
        { el: a, undo: { label: 'Later', glyph: art('later'), onClick } },
        { el: b, undo: { label: 'Ghostified', glyph: BUTTON, onClick } },
      ],
      { labelled: false },
    );
    const html = (markup: string) => {
      const d = document.createElement('div');
      d.innerHTML = markup;
      return d.innerHTML;
    };
    const button = (el: Element) => slotOf(el)?.querySelector('button')?.innerHTML;
    expect(button(a)).toBe(html(glyphSvg(art('later'))));
    expect(button(b)).toBe(html(glyphSvg(EMOJI_GHOST)));
    // A new glyph redraws the button.
    v.set([{ el: a, undo: { label: 'Later', glyph: art('star'), onClick } }], { labelled: false });
    expect(button(a)).toBe(html(glyphSvg(art('star'))));
    v.destroy();
  });

  it('runs the latest undo, keeps the button while nothing it shows changes, and keeps presses from the site', () => {
    const { a } = setup();
    const first = vi.fn();
    const second = vi.fn();
    const v = veil(document);
    v.set([{ el: a, undo: { label: 'Later', onClick: first } }], { labelled: false });
    const button = slotOf(a)?.querySelector('button');
    v.set([{ el: a, undo: { label: 'Later', onClick: second } }], { labelled: false });
    expect(slotOf(a)?.querySelector('button')).toBe(button);
    const site = vi.fn();
    a.addEventListener('click', site);
    a.addEventListener('mousedown', site);
    button?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
    button?.click();
    expect(site).not.toHaveBeenCalled();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
    // A new list redraws it.
    v.set([{ el: a, undo: { label: 'Bookmarked', onClick: second } }], { labelled: false });
    expect(slotOf(a)?.textContent).toBe('Bookmarked');
    // Without undo (the picker): the label is back on the veil and the button is gone.
    v.set([{ el: a }]);
    expect(slotOf(a)).toBeFalsy();
    expect(rootOf(a)?.querySelector('.hl-label')?.textContent).toBe('Ghostified');
    v.destroy();
  });

  it('keeps the label inside the item: turned below at a top corner without room above', () => {
    const { a, b } = setup();
    const label = { ...DEFAULT_LABEL_STYLE, position: 'above' as const };
    const undo = { label: 'Later', onClick: () => {} };
    const tight = veil(document, {
      label,
      placement: { corner: 'top-right', vertical: 4, horizontal: 8 },
    });
    tight.set([{ el: a, undo }], { labelled: false });
    expect(slotOf(a)?.classList.contains('below')).toBe(true);
    const roomy = veil(document, {
      label,
      placement: { corner: 'top-right', vertical: 60, horizontal: 8 },
    });
    roomy.set([{ el: b, undo }], { labelled: false });
    expect(slotOf(b)?.classList.contains('below')).toBe(false);
    tight.destroy();
    roomy.destroy();
    const fixed = veil(document, {
      label: { ...label, flip: false },
      placement: { corner: 'top-right', vertical: 4, horizontal: 8 },
    });
    fixed.set([{ el: a, undo }], { labelled: false });
    expect(slotOf(a)?.classList.contains('below')).toBe(false);
    fixed.destroy();
  });

  it('draws each box in its veil style', () => {
    const { a } = setup();
    const look = { ...DEFAULT_VEIL_STYLE, color: '#ff0000', opacity: 30, shadow: 'soft' as const };
    const v = veil(document);
    v.set([{ el: a, look }]);
    const box = rootOf(a)?.querySelector<HTMLElement>('.hl.ghost');
    for (const [k, val] of Object.entries(veilVars(look)))
      expect(box?.style.getPropertyValue(k)).toBe(val);
    v.destroy();
  });

  it('hides what each item’s veil mode says, and leaves no trace', () => {
    const { a, b } = setup();
    b.innerHTML = '<h2>B post</h2><img src="b.jpg">';
    b.setAttribute('style', 'color: red;');
    document.body.style.backgroundColor = 'rgb(15, 15, 15)';
    const before = document.body.innerHTML;
    const v = veil(document);
    const deep = { ...DEFAULT_VEIL_STYLE, mode: 'deep' as const };
    const media = { ...DEFAULT_VEIL_STYLE, mode: 'media' as const };
    const filter = (el: Element) =>
      rootOf(el)?.querySelector<HTMLElement>('.hl.ghost')?.style.getPropertyValue('--gv-filter');
    const backed = (el: HTMLElement) => el.style.backgroundColor === 'rgb(15, 15, 15)';
    const mediaOf = (el: HTMLElement) =>
      el.hasAttribute('data-feedgrab-media') && el.style.getPropertyValue('--fd-media-filter');
    const undo = { label: 'Later', onClick: () => {} };

    v.set([
      { el: a, look: deep, undo },
      { el: b, look: media, undo },
    ]);
    // One veil in each: Deep blurs over an opaque item, Media the item's media only.
    expect(document.querySelectorAll('[data-ghostify-veil]')).toHaveLength(2);
    expect([backed(a), mediaOf(a), filter(a)]).toEqual([true, false, 'blur(6px) saturate(60%)']);
    expect([backed(b), mediaOf(b), filter(b)]).toEqual([false, 'blur(6px) saturate(60%)', 'none']);
    // Showing hidden shows both in full.
    v.set(
      [
        { el: a, look: deep, undo },
        { el: b, look: media, undo },
      ],
      { bare: true },
    );
    expect([backed(a), mediaOf(b)]).toEqual([false, false]);
    // Another style on the same item redraws it; Veil changes nothing on the item itself.
    v.set([{ el: a }, { el: b, look: deep }]);
    expect([backed(a), mediaOf(a)]).toEqual([false, false]);
    expect([backed(b), mediaOf(b), filter(b)]).toEqual([true, false, 'blur(6px) saturate(60%)']);
    v.destroy();
    expect(document.body.innerHTML).toBe(before);
    document.body.removeAttribute('style');
  });

  it('keeps hovers and clicks from the post under Show hidden, not under the picker', () => {
    const { a } = setup();
    const v = veil(document);
    const host = () => a.querySelector<HTMLElement>('[data-ghostify-veil]') as HTMLElement;
    const seen: string[] = [];
    for (const t of ['click', 'mousedown', 'pointerover'])
      a.addEventListener(t, () => seen.push(t));
    const fire = (t: string) =>
      rootOf(a)
        ?.querySelector('.hl.ghost')
        ?.dispatchEvent(new Event(t, { bubbles: true, composed: true }));
    v.set([{ el: a, undo: { label: 'Later', onClick: () => {} } }], { labelled: false });
    expect(host().style.pointerEvents).toBe('auto');
    for (const t of ['click', 'mousedown', 'pointerover']) fire(t);
    expect(seen).toEqual(['pointerover']);
    // The picker's veil: the post can be hovered and clicked to pick feeds.
    v.set([{ el: a }]);
    expect(host().style.pointerEvents).toBe('none');
    fire('click');
    expect(seen).toEqual(['pointerover', 'click']);
    v.destroy();
  });

  it('Showing hidden leaves the post in full and usable, with only its undo glyph', () => {
    const { a } = setup();
    const onClick = vi.fn();
    const v = veil(document);
    const host = () => a.querySelector<HTMLElement>('[data-ghostify-veil]') as HTMLElement;
    const undo = { label: 'Later', glyph: art('later'), onClick };
    v.set([{ el: a, list: 'Later', undo }], { labelled: false, bare: true });
    expect(rootOf(a)?.querySelector('.hl')).toBeNull();
    expect(slotOf(a)?.classList.contains('nolabels')).toBe(true);
    const button = slotOf(a)?.querySelector('button');
    expect(button?.getAttribute('aria-label')).toBe('Later: click to undo');
    expect(button?.querySelector('svg')).toBeTruthy();
    expect(host().style.pointerEvents).toBe('none');
    const site = vi.fn();
    a.addEventListener('click', site);
    a.click();
    expect(site).toHaveBeenCalledOnce();
    button?.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(site).toHaveBeenCalledOnce();
    // Blurred again: the box is back and the post is kept from the pointer.
    v.set([{ el: a, list: 'Later', undo }], { labelled: false });
    expect(rootOf(a)?.querySelector('.hl.ghost')).toBeTruthy();
    expect(slotOf(a)?.classList.contains('nolabels')).toBe(false);
    expect(host().style.pointerEvents).toBe('auto');
    v.destroy();
  });
});

describe('veil vars', () => {
  it('are the default veil’s in the stylesheet, and Media Veil’s box blurs nothing', () => {
    for (const [k, v] of Object.entries(veilVars(DEFAULT_VEIL_STYLE)))
      expect(HIGHLIGHT_CSS).toContain(`${k}: ${v};`);
    const media = { ...DEFAULT_VEIL_STYLE, mode: 'media' as const };
    expect(veilVars(media)).toEqual({ ...veilVars(DEFAULT_VEIL_STYLE), '--gv-filter': 'none' });
    expect(veilFilter(media)).toBe('blur(6px) saturate(60%)');
  });

  it('turn a veil style into CSS', () => {
    expect(veilVars(DEFAULT_VEIL_STYLE)).toEqual({
      '--gv-tint': 'color-mix(in srgb, #7c5cff 12%, transparent)',
      '--gv-filter': 'blur(6px) saturate(60%)',
      '--gv-border': '1px dashed #7c5cffcc',
      '--gv-radius': '6px',
      '--gv-shadow': 'none',
    });
    const plain = veilVars({
      ...DEFAULT_VEIL_STYLE,
      blur: 0,
      saturation: 100,
      borderStyle: 'none',
      shadow: 'strong',
      shadowColor: '#000000',
    });
    expect(plain['--gv-filter']).toBe('none');
    expect(plain['--gv-border']).toBe('none');
    expect(plain['--gv-shadow']).toContain('color-mix(in srgb, #000000 60%, transparent)');
    expect(veilVars({ ...DEFAULT_VEIL_STYLE, borderWidth: 0 })['--gv-border']).toBe('none');
  });
});

describe('picking state', () => {
  it('the page cannot turn it on with an attribute or an event', () => {
    const cb = vi.fn();
    const off = onPicking(document, cb);
    document.documentElement.setAttribute('data-ghostify-picking', '');
    document.dispatchEvent(new CustomEvent('ghostify:picking'));
    expect(isPicking(document)).toBe(false);
    expect(cb).not.toHaveBeenCalled();
    document.documentElement.removeAttribute('data-ghostify-picking');

    setPicking(document, true);
    expect(cb).toHaveBeenLastCalledWith(true);
    setPicking(document, false);
    expect(cb).toHaveBeenLastCalledWith(false);
    off();
  });
});
