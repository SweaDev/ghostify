import { veil } from '@/src/feed/reveal';
import { DEFAULT_LABEL_STYLE } from '@/src/store/label-style';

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
    v.set([{ el: a, state: 'later' }, { el: b }]);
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
    v.set([{ el: a, state: 'snoozed', undo: { label: 'Snoozed', onClick } }], false);
    const slot = slotOf(a)!;
    expect(rootOf(a)?.querySelector('.hl-label')).toBeNull();
    expect(slot.style.getPropertyValue('bottom')).toBe('20px');
    expect(slot.style.getPropertyValue('left')).toBe('12px');
    expect(slot.style.getPropertyValue('top')).toBe('');
    expect(slot.classList.contains('show')).toBe(true);
    expect(slot.textContent).toBe('Snoozed');
    expect(slot.querySelector('button')?.getAttribute('aria-label')).toBe('Snoozed: click to undo');
    v.destroy();
  });

  it('runs the latest undo, keeps the button while nothing it shows changes, and keeps presses from the site', () => {
    const { a } = setup();
    const first = vi.fn();
    const second = vi.fn();
    const v = veil(document);
    v.set([{ el: a, undo: { label: 'Later', onClick: first } }], false);
    const button = slotOf(a)?.querySelector('button');
    v.set([{ el: a, undo: { label: 'Later', onClick: second } }], false);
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
    v.set([{ el: a, undo: { label: 'Bookmarked', onClick: second } }], false);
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
    tight.set([{ el: a, undo }], false);
    expect(slotOf(a)?.classList.contains('below')).toBe(true);
    const roomy = veil(document, {
      label,
      placement: { corner: 'top-right', vertical: 60, horizontal: 8 },
    });
    roomy.set([{ el: b, undo }], false);
    expect(slotOf(b)?.classList.contains('below')).toBe(false);
    tight.destroy();
    roomy.destroy();
    const fixed = veil(document, {
      label: { ...label, flip: false },
      placement: { corner: 'top-right', vertical: 4, horizontal: 8 },
    });
    fixed.set([{ el: a, undo }], false);
    expect(slotOf(a)?.classList.contains('below')).toBe(false);
    fixed.destroy();
  });
});
