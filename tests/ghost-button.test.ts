import { mountGhostButton } from '@/src/feed/ghost-button';
import { type ButtonStyle, DEFAULT_BUTTON_STYLE } from '@/src/store/button-style';
import type { ButtonPlacement } from '@/src/store/settings';

function setup(placement?: ButtonPlacement, style?: ButtonStyle) {
  document.body.innerHTML = '<ul><li class="item"><p>hi</p></li></ul><footer>x</footer>';
  const onGhost = vi.fn();
  const gb = mountGhostButton(document, {
    resolve: (el) => el.closest('.item') ?? undefined,
    onGhost,
    placement,
    style,
  });
  const btn = gb.host.shadowRoot?.querySelector('button') as HTMLButtonElement;
  const aura = gb.host.shadowRoot?.querySelector('.aura') as HTMLElement;
  return { gb, btn, aura, onGhost };
}

const over = (el: Element) => el.dispatchEvent(new Event('pointerover', { bubbles: true }));

describe('ghost button', () => {
  it.each([
    [undefined, 28, 166],
    [{ corner: 'top-left', vertical: 4, horizontal: 12 }, 24, 22],
    [{ corner: 'bottom-left', vertical: 4, horizontal: 12 }, 80, 22],
    [{ corner: 'bottom-right', vertical: 0, horizontal: 0 }, 84, 174],
  ] as const)('places the button at %o', (placement, top, left) => {
    const { gb, btn } = setup(placement && { ...placement });
    const item = document.querySelector('.item') as Element;
    item.getBoundingClientRect = () => new DOMRect(10, 20, 200, 100);
    over(item);
    expect(btn.style.top).toBe(`${top}px`);
    expect(btn.style.left).toBe(`${left}px`);
    gb.destroy();
  });

  it('takes its look and size from the style', () => {
    const style = { ...DEFAULT_BUTTON_STYLE, size: 48, gradient: false, fill: '#112233' };
    const { gb, btn } = setup(undefined, style);
    const item = document.querySelector('.item') as Element;
    item.getBoundingClientRect = () => new DOMRect(10, 20, 200, 100);
    over(item);
    expect(btn.style.left).toBe('154px');
    expect(btn.style.getPropertyValue('--gb-size')).toBe('48px');
    expect(btn.style.getPropertyValue('--gb-bg')).toBe('#112233');
    expect(btn.querySelector('.g-body')).toBeTruthy();
    gb.destroy();
  });

  it('can show the emoji glyph', () => {
    const { gb, btn } = setup(undefined, { ...DEFAULT_BUTTON_STYLE, glyph: 'emoji' });
    expect(btn.querySelector('text')?.textContent).toBe('👻');
    expect(btn.querySelector('.g-body')).toBeNull();
    gb.destroy();
  });

  it('keeps the button on screen while the item edge is scrolled away', () => {
    const { gb, btn } = setup({ corner: 'bottom-right', vertical: 8, horizontal: 8 });
    const item = document.querySelector('.item') as Element;
    item.getBoundingClientRect = () => new DOMRect(0, 100, 200, innerHeight * 2);
    over(item);
    expect(btn.style.top).toBe(`${innerHeight - 44}px`);
    gb.destroy();
  });

  it('shows over a hovered item and ghostifies it on click', async () => {
    const { gb, btn, onGhost } = setup();
    const item = document.querySelector('.item') as Element;
    over(item.querySelector('p') as Element);
    expect(gb.target).toBe(item);
    expect(btn.classList.contains('on')).toBe(true);
    btn.click();
    await vi.waitFor(() => expect(onGhost).toHaveBeenCalledWith(item));
    await vi.waitFor(() => expect(gb.target).toBeUndefined());
    gb.destroy();
  });

  it('haunts the item while the button is hovered', () => {
    const { gb, btn, aura } = setup();
    const item = document.querySelector('.item') as Element;
    item.getBoundingClientRect = () => new DOMRect(10, 20, 200, 100);
    over(item);
    btn.dispatchEvent(new Event('pointerenter'));
    expect(aura.classList.contains('haunt')).toBe(true);
    expect(aura.style.width).toBe('200px');
    expect(aura.style.top).toBe('20px');
    btn.dispatchEvent(new Event('pointerleave'));
    expect(aura.classList.contains('haunt')).toBe(false);
    gb.destroy();
  });

  it('mists the item, ghostifies it, then lifts the mist', async () => {
    vi.useFakeTimers();
    try {
      const { gb, btn, aura, onGhost } = setup();
      const item = document.querySelector('.item') as Element;
      over(item);
      btn.dispatchEvent(new Event('pointerenter'));
      btn.click();
      expect(btn.classList.contains('out')).toBe(true);
      expect(aura.classList.contains('vanish')).toBe(true);
      expect(onGhost).not.toHaveBeenCalled();
      over(document.querySelector('footer') as Element);
      expect(gb.target).toBe(item);
      await vi.advanceTimersByTimeAsync(320);
      expect(onGhost).toHaveBeenCalledWith(item);
      expect(aura.classList.contains('lift')).toBe(true);
      await vi.advanceTimersByTimeAsync(420);
      expect(gb.target).toBeUndefined();
      expect(aura.className).toBe('aura');
      gb.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('has no animation by default and plays the chosen ones', () => {
    const plain = setup();
    expect(plain.btn.className).toBe('btn gb hv-none ck-none');
    plain.gb.destroy();
    const { gb, btn } = setup(undefined, {
      ...DEFAULT_BUTTON_STYLE,
      hover: 'pulse',
      click: 'squash',
    });
    expect(btn.classList.contains('hv-pulse')).toBe(true);
    expect(btn.classList.contains('ck-squash')).toBe(true);
    const css = gb.host.shadowRoot?.querySelector('style')?.textContent ?? '';
    for (const k of ['gb-pulse', 'gb-spin', 'gb-poof', 'gb-squash'])
      expect(css).toContain(`@keyframes ${k}`);
    gb.destroy();
  });

  it('skips the mist when it is off and ghostifies after the click animation', async () => {
    vi.useFakeTimers();
    try {
      const style = { ...DEFAULT_BUTTON_STYLE, aura: false, click: 'poof' as const };
      const { gb, btn, aura, onGhost } = setup(undefined, style);
      const item = document.querySelector('.item') as Element;
      over(item);
      btn.dispatchEvent(new Event('pointerenter'));
      expect(aura.classList.contains('haunt')).toBe(false);
      btn.click();
      expect(aura.className).toBe('aura');
      await vi.advanceTimersByTimeAsync(449);
      expect(onGhost).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect(onGhost).toHaveBeenCalledWith(item);
      expect(aura.className).toBe('aura');
      await vi.advanceTimersByTimeAsync(10);
      expect(gb.target).toBeUndefined();
      gb.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('hides outside items and unmounts cleanly', () => {
    const { gb, btn } = setup();
    over(document.querySelector('.item') as Element);
    over(document.querySelector('footer') as Element);
    expect(btn.classList.contains('on')).toBe(false);
    gb.destroy();
    expect(document.querySelector('[data-ghostify]')).toBeNull();
  });

  it('stays visible when an overlay outside the item covers it (hover preview)', () => {
    const { gb, btn } = setup();
    const item = document.querySelector('.item') as Element;
    item.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
    const preview = document.createElement('div');
    document.body.append(preview);
    const move = (x: number, y: number) =>
      preview.dispatchEvent(
        new MouseEvent('pointerover', { bubbles: true, clientX: x, clientY: y }),
      );
    over(item);
    move(50, 50);
    expect(gb.target).toBe(item);
    expect(btn.classList.contains('on')).toBe(true);
    move(300, 50);
    expect(btn.classList.contains('on')).toBe(false);
    gb.destroy();
  });

  it('shows a toast with an action', () => {
    const { gb } = setup();
    const run = vi.fn();
    gb.toast('Ghostified', { label: 'Undo', run });
    const action = gb.host.shadowRoot?.querySelector('.toast button') as HTMLButtonElement;
    action.click();
    expect(run).toHaveBeenCalled();
    expect(gb.host.shadowRoot?.querySelector('.toast')).toBeNull();
    gb.destroy();
  });
});
