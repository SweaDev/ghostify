import { labelReveal } from '@/src/feed/label-reveal';

function setup(enabled = true) {
  document.body.innerHTML = '';
  const reveal = labelReveal();
  const make = () => {
    const slot = document.createElement('div');
    const btn = document.createElement('button');
    slot.append(btn);
    document.body.append(slot);
    if (enabled) reveal.add(slot, btn);
    return { slot, btn };
  };
  return { reveal, a: make(), b: make() };
}
const ptr = (el: Element, type: string, pointerType: string) =>
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerType }));
const cls = (el: Element) => [...el.classList].sort().join(' ');

describe('label reveal', () => {
  it('shows the label while a mouse hovers, and a press runs the button', () => {
    const { reveal, a } = setup();
    ptr(a.slot, 'pointerenter', 'mouse');
    expect(cls(a.slot)).toBe('show');
    ptr(a.btn, 'pointerdown', 'mouse');
    expect(reveal.swallow(a.btn)).toBe(false);
    ptr(a.slot, 'pointerleave', 'mouse');
    reveal.reset();
    expect(cls(a.slot)).toBe('');
  });

  it('a first tap only reveals and selects; the next tap runs it', () => {
    const { reveal, a, b } = setup();
    ptr(a.slot, 'pointerenter', 'touch');
    expect(cls(a.slot)).toBe('');
    ptr(a.btn, 'pointerdown', 'touch');
    expect(reveal.swallow(a.btn)).toBe(true);
    expect(cls(a.slot)).toBe('sel show');
    // It stays shown after the finger lifts.
    ptr(a.slot, 'pointerleave', 'touch');
    expect(cls(a.slot)).toBe('sel show');
    ptr(a.btn, 'pointerdown', 'touch');
    expect(reveal.swallow(a.btn)).toBe(false);
    // Touching another button moves the label and the selection there.
    ptr(b.btn, 'pointerdown', 'touch');
    expect(reveal.swallow(b.btn)).toBe(true);
    expect(cls(a.slot)).toBe('');
    expect(cls(b.slot)).toBe('sel show');
  });

  it('hovering another button ends a tap selection', () => {
    const { a, b } = setup();
    ptr(a.btn, 'pointerdown', 'touch');
    ptr(b.slot, 'pointerenter', 'mouse');
    expect(cls(a.slot)).toBe('');
    expect(cls(b.slot)).toBe('show');
  });

  it('runs every press when labels are off', () => {
    const { reveal, a } = setup(false);
    ptr(a.btn, 'pointerdown', 'touch');
    expect(reveal.swallow(a.btn)).toBe(false);
    expect(cls(a.slot)).toBe('');
  });
});
