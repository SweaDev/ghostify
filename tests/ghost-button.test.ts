import { mountGhostButton } from '@/src/feed/ghost-button';
import { glyphSvg } from '@/src/look/button-look';
import { type ButtonStyle, DEFAULT_BUTTON_STYLE } from '@/src/store/button-style';
import { art, BUTTON, char, EMOJI_GHOST } from '@/src/store/glyph';
import { DEFAULT_LABEL_STYLE, type LabelStyle } from '@/src/store/label-style';
import type { ButtonPlacement } from '@/src/store/settings';

function setup(placement?: ButtonPlacement, style?: ButtonStyle) {
  document.body.innerHTML = '<ul><li class="item"><p>hi</p></li></ul><footer>x</footer>';
  const onGhost = vi.fn();
  const look = { placement, style };
  const gb = mountGhostButton(document, {
    resolve: (el) => el.closest('.item') ?? undefined,
    look: () => look,
    onGhost,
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
    const { gb, btn } = setup(undefined, { ...DEFAULT_BUTTON_STYLE, glyph: EMOJI_GHOST });
    over(document.querySelector('.item') as Element);
    expect(btn.querySelector('text')?.textContent).toBe('👻');
    expect(btn.querySelector('.g-body')).toBeNull();
    gb.destroy();
  });

  it('rides with the item while its edge is scrolled away', () => {
    const { gb, btn } = setup({ corner: 'bottom-right', vertical: 8, horizontal: 8 });
    const item = document.querySelector('.item') as Element;
    item.getBoundingClientRect = () => new DOMRect(0, 100, 200, innerHeight * 2);
    over(item);
    expect(btn.style.top).toBe(`${100 + innerHeight * 2 - 44}px`);
    gb.destroy();
  });

  it('places the button in document coordinates, so the page scroll carries it', () => {
    const { gb, btn } = setup();
    const item = document.querySelector('.item') as Element;
    item.getBoundingClientRect = () => new DOMRect(10, 20, 200, 100);
    const host = document.querySelector('[data-ghostify]') as HTMLElement;
    expect(host.style.position).toBe('absolute');
    // The page scrolled 500px: the host's origin is 500px above the viewport.
    host.getBoundingClientRect = () => new DOMRect(0, -500, 0, 0);
    over(item);
    expect(btn.style.top).toBe(`${20 + 8 + 500}px`);
    gb.destroy();
  });

  it('hides the button while a site header covers its spot', () => {
    const { gb, btn } = setup();
    const item = document.querySelector('.item') as Element;
    const header = document.createElement('header');
    document.body.append(header);
    let hits: Element[] = [header, item];
    // happy-dom has no hit testing: stand in for it.
    Object.assign(document, { elementsFromPoint: () => hits });
    over(item);
    expect(btn.classList.contains('covered')).toBe(true);
    hits = [item];
    over(item);
    expect(btn.classList.contains('covered')).toBe(false);
    Reflect.deleteProperty(document, 'elementsFromPoint');
    header.remove();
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
    over(document.querySelector('.item') as Element);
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

describe('action tray', () => {
  const TRAY = [
    { id: 'bookmark-hide', label: 'Bookmark', hides: true },
    { id: 'bookmark-only', label: 'Bookmark only', hides: false },
  ];
  function trayed(placement?: ButtonPlacement, look: Partial<LabelStyle> = {}) {
    document.body.innerHTML = '<ul><li class="item"><p>hi</p></li></ul>';
    const onGhost = vi.fn();
    const onAction = vi.fn();
    const worn = {
      placement,
      tray: TRAY,
      label: {
        ...DEFAULT_LABEL_STYLE,
        show: true,
        color: '#ffffff',
        background: '#000000',
        size: 12,
        weight: 600,
        radius: 4,
        ...look,
      },
    };
    const gb = mountGhostButton(document, {
      resolve: (el) => el.closest('.item') ?? undefined,
      look: () => worn,
      onGhost,
      onAction,
      longPressMs: 20,
    });
    const root = gb.host.shadowRoot as ShadowRoot;
    const btn = root.querySelector('.btn') as HTMLButtonElement;
    const tray = root.querySelector('.tray') as HTMLElement;
    const item = document.querySelector('.item') as Element;
    item.getBoundingClientRect = () => new DOMRect(10, 20, 200, 100);
    over(item);
    const items = [...root.querySelectorAll<HTMLButtonElement>('.tray .gb')];
    return { gb, btn, tray, items, item, onGhost, onAction };
  }
  const press = (el: Element) =>
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
  const release = (el: Element) =>
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));

  it('renders labeled tray buttons in the button look', () => {
    const { gb, btn, tray, items } = trayed();
    expect(items.map((b) => b.getAttribute('aria-label'))).toEqual(['Bookmark', 'Bookmark only']);
    expect([...tray.querySelectorAll('.lbl')].map((l) => l.textContent)).toEqual([
      'Bookmark',
      'Bookmark only',
    ]);
    expect(tray.getAttribute('role')).toBe('menu');
    expect(tray.style.getPropertyValue('--lb-size')).toBe('12px');
    expect(tray.style.getPropertyValue('--gb-size')).toBe('36px');
    expect(btn.getAttribute('aria-haspopup')).toBe('menu');
    gb.destroy();
  });

  it('draws each tray button with its action’s glyph, the look’s for the ghost button’s', () => {
    document.body.innerHTML = '<ul><li class="item"><p>hi</p></li></ul>';
    const look = {
      style: { ...DEFAULT_BUTTON_STYLE, glyph: EMOJI_GHOST },
      tray: [
        { id: 'view', label: 'View', hides: true, glyph: art('eye') },
        { id: 'ghostify', label: 'Ghostify', hides: true, glyph: BUTTON },
        { id: 'mine', label: 'Mine', hides: true },
        { id: 'star', label: 'Star', hides: false, glyph: { ...char('★'), color: '#ff0000' } },
      ],
    };
    const gb = mountGhostButton(document, {
      resolve: (el) => el.closest('.item') ?? undefined,
      look: () => look,
      onGhost: vi.fn(),
      onAction: vi.fn(),
    });
    over(document.querySelector('.item') as Element);
    const root = gb.host.shadowRoot as ShadowRoot;
    const items = [...root.querySelectorAll<HTMLButtonElement>('.tray .gb')];
    // As the DOM serializes it.
    const html = (markup: string) => {
      const d = document.createElement('div');
      d.innerHTML = markup;
      return d.innerHTML;
    };
    expect(items.map((b) => b.innerHTML)).toEqual(
      [art('eye'), EMOJI_GHOST, EMOJI_GHOST, { ...char('★'), color: '#ff0000' }].map((g) =>
        html(glyphSvg(g)),
      ),
    );
    expect((root.querySelector('.btn') as HTMLElement).innerHTML).toBe(html(glyphSvg(EMOJI_GHOST)));
    gb.destroy();
  });

  it('opens on a long press, swallows the click that ends it, and runs an action', async () => {
    const { gb, btn, tray, items, item, onGhost, onAction } = trayed();
    press(btn);
    await vi.waitFor(() => expect(gb.trayOpen).toBe(true));
    expect(tray.classList.contains('open')).toBe(true);
    release(btn);
    btn.click();
    expect(gb.trayOpen).toBe(true);
    expect(onGhost).not.toHaveBeenCalled();
    // Moving over the page keeps the tray and its target.
    over(document.body);
    expect(gb.target).toBe(item);
    items[1]?.click();
    await vi.waitFor(() => expect(onAction).toHaveBeenCalledWith(item, 'bookmark-only'));
    await vi.waitFor(() => expect(gb.trayOpen).toBe(false));
    expect(onGhost).not.toHaveBeenCalled();
    gb.destroy();
  });

  it('moves the open tray to another hovered item, which its actions then act on', async () => {
    const { gb, btn, tray, items, item, onAction } = trayed();
    const next = document.createElement('li');
    next.className = 'item';
    next.innerHTML = '<p>next</p>';
    next.getBoundingClientRect = () => new DOMRect(10, 200, 200, 100);
    item.after(next);
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(gb.trayOpen).toBe(true);
    over(next.querySelector('p') as Element);
    expect(gb.target).toBe(next);
    expect(gb.trayOpen).toBe(true);
    expect(tray.classList.contains('open')).toBe(true);
    expect(btn.style.top).toBe('208px');
    expect(tray.style.top).toBe('208px');
    // Off the items, the tray stays on the last one.
    over(document.body);
    expect(gb.target).toBe(next);
    items[0]?.click();
    await vi.waitFor(() => expect(onAction).toHaveBeenCalledWith(next, 'bookmark-hide'));
    gb.destroy();
  });

  it('turns into a muted × that hides the actions while the tray is open', () => {
    const { gb, btn } = trayed();
    expect(btn.title).toBe('Ghostify (long-press for more)');
    const ghost = btn.innerHTML;
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(btn.classList.contains('close')).toBe(true);
    expect(btn.title).toBe('Hide actions');
    expect(btn.getAttribute('aria-label')).toBe('Hide actions');
    expect(btn.innerHTML).not.toBe(ghost);
    btn.click();
    expect(gb.trayOpen).toBe(false);
    expect(btn.classList.contains('close')).toBe(false);
    expect(btn.title).toBe('Ghostify (long-press for more)');
    expect(btn.getAttribute('aria-label')).toBe('Ghostify this item');
    expect(btn.innerHTML).toBe(ghost);
    gb.destroy();
  });

  it('a short press still ghostifies', async () => {
    const { gb, btn, onGhost } = trayed();
    press(btn);
    release(btn);
    btn.click();
    await vi.waitFor(() => expect(onGhost).toHaveBeenCalled());
    expect(gb.trayOpen).toBe(false);
    gb.destroy();
  });

  it('opens left of a right-corner button and right of a left-corner one', () => {
    const right = trayed();
    right.btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(right.tray.classList.contains('left')).toBe(true);
    right.gb.destroy();
    const left = trayed({ corner: 'top-left', vertical: 8, horizontal: 8 });
    left.btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(left.tray.classList.contains('left')).toBe(false);
    expect(left.tray.style.left).toBe(`${18 + 36 + 6}px`);
    left.gb.destroy();
  });

  it('flips when the tray would leave the viewport', () => {
    const { gb, btn, tray, item } = trayed({ corner: 'top-left', vertical: 8, horizontal: 8 });
    item.getBoundingClientRect = () => new DOMRect(900, 20, 100, 100);
    over(item);
    tray.getBoundingClientRect = () => new DOMRect(0, 0, 200, 40);
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(tray.classList.contains('left')).toBe(true);
    expect(tray.style.left).toBe(`${908 - 6 - 200}px`);
    gb.destroy();
  });

  it('keeps labels out of the layout, below the buttons when there is no room above', () => {
    const { gb, btn, tray, item } = trayed();
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    // Button top 28: a 12px label needs 21.2px above it, more than the 20px left above the edge.
    expect(tray.classList.contains('below')).toBe(true);
    expect(tray.style.top).toBe('28px');
    item.getBoundingClientRect = () => new DOMRect(10, 200, 200, 100);
    window.dispatchEvent(new Event('resize'));
    return vi.waitFor(() => {
      expect(tray.classList.contains('below')).toBe(false);
      expect(tray.style.top).toBe('208px');
      gb.destroy();
    });
  });

  it('puts labels below when set, flipping above at the bottom edge unless flip is off', () => {
    const vh = window.innerHeight;
    for (const flip of [true, false]) {
      const { gb, btn, tray, item } = trayed(undefined, { position: 'below', gap: 8, flip });
      item.getBoundingClientRect = () => new DOMRect(10, 200, 200, 100);
      btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      expect(tray.classList.contains('below')).toBe(true);
      expect(tray.style.getPropertyValue('--lb-gap')).toBe('8px');
      gb.destroy();
      // Near the bottom of the window there's no room below the buttons.
      const low = trayed(undefined, { position: 'below', gap: 8, flip });
      low.item.getBoundingClientRect = () => new DOMRect(10, vh - 50, 200, 50);
      over(low.item);
      low.btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      expect(low.tray.classList.contains('below')).toBe(!flip);
      low.gb.destroy();
    }
  });

  it('keeps labels above with flip off, even at the top edge', () => {
    const { gb, btn, tray } = trayed(undefined, { flip: false });
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(tray.classList.contains('below')).toBe(false);
    gb.destroy();
  });

  it('on touch, a first tap shows the label and selects; the next tap runs the action', async () => {
    const { gb, btn, items, item, onAction } = trayed();
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    const tap = (b: HTMLElement) => {
      b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
      b.click();
    };
    const [a, b] = items as [HTMLButtonElement, HTMLButtonElement];
    tap(a);
    expect(a.parentElement?.className).toBe('slot show sel');
    tap(b);
    expect(a.parentElement?.className).toBe('slot');
    expect(b.parentElement?.className).toBe('slot show sel');
    expect(onAction).not.toHaveBeenCalled();
    expect(gb.trayOpen).toBe(true);
    tap(b);
    await vi.waitFor(() => expect(onAction).toHaveBeenCalledWith(item, 'bookmark-only'));
    gb.destroy();
  });

  it('tray buttons haunt the item on hover, and while a tap keeps one selected', () => {
    const { gb, btn, items } = trayed();
    const aura = gb.host.shadowRoot?.querySelector('.aura') as HTMLElement;
    const haunted = () => aura.classList.contains('haunt');
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    const [a, b] = items as [HTMLButtonElement, HTMLButtonElement];
    const ptr = (el: Element, type: string, pointerType: string) =>
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType }));
    ptr(a, 'pointerenter', 'mouse');
    expect(haunted()).toBe(true);
    ptr(a, 'pointerleave', 'mouse');
    expect(haunted()).toBe(false);
    // A first tap selects b; the item stays haunted once the finger lifts.
    ptr(b, 'pointerenter', 'touch');
    ptr(b, 'pointerdown', 'touch');
    b.click();
    ptr(b, 'pointerleave', 'touch');
    expect(gb.trayOpen).toBe(true);
    expect(haunted()).toBe(true);
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(gb.trayOpen).toBe(false);
    expect(haunted()).toBe(false);
    gb.destroy();
  });

  it('a mouse press on a hovered tray button runs it at once', async () => {
    const { gb, btn, items, item, onAction } = trayed();
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    const a = items[0] as HTMLButtonElement;
    a.parentElement?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    expect(a.parentElement?.classList.contains('show')).toBe(true);
    a.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
    a.click();
    await vi.waitFor(() => expect(onAction).toHaveBeenCalledWith(item, 'bookmark-hide'));
    gb.destroy();
  });

  it('opens with the keyboard, moves with arrows and closes with Escape or a press outside', () => {
    const { gb, btn, items } = trayed({ corner: 'top-left', vertical: 8, horizontal: 8 });
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(gb.trayOpen).toBe(true);
    expect(gb.host.shadowRoot?.activeElement).toBe(items[0]);
    items[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(gb.host.shadowRoot?.activeElement).toBe(items[1]);
    items[1]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(gb.trayOpen).toBe(false);
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(gb.trayOpen).toBe(true);
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(gb.trayOpen).toBe(false);
    gb.destroy();
  });

  it('wears the look of each item’s feed, and keeps its nodes between items of one look', async () => {
    document.body.innerHTML =
      '<p class="item" id="a"></p><p class="item" id="a2"></p><p class="item" id="b"></p>';
    const [a, a2, b] = [...document.querySelectorAll('.item')] as [Element, Element, Element];
    for (const el of [a, a2, b]) el.getBoundingClientRect = () => new DOMRect(10, 20, 400, 200);
    const plain = { tray: TRAY };
    const own = {
      placement: { corner: 'bottom-left', vertical: 4, horizontal: 12 } as const,
      style: { ...DEFAULT_BUTTON_STYLE, size: 48, hover: 'pulse', glyph: EMOJI_GHOST } as const,
      label: { ...DEFAULT_LABEL_STYLE, show: false },
      tray: [{ id: 'later', label: 'Later', hides: true }],
    };
    const onAction = vi.fn();
    const gb = mountGhostButton(document, {
      resolve: (el) => el.closest('.item') ?? undefined,
      look: (el) => (el === b ? own : plain),
      onGhost: vi.fn(),
      onAction,
    });
    const root = gb.host.shadowRoot as ShadowRoot;
    const btn = root.querySelector('.btn') as HTMLButtonElement;
    const tray = root.querySelector('.tray') as HTMLElement;
    const names = () =>
      [...tray.querySelectorAll('.gb')].map((x) => x.getAttribute('aria-label') ?? '');
    const state = () => ({
      at: [btn.style.left, btn.style.top],
      size: btn.style.getPropertyValue('--gb-size'),
      pulse: btn.classList.contains('hv-pulse'),
      labels: !tray.classList.contains('nolabels'),
      tray: names(),
      glyph: btn.innerHTML,
    });
    over(a);
    const before = state();
    expect(before).toMatchObject({ at: ['366px', '28px'], size: '36px', pulse: false });
    expect(before).toMatchObject({ labels: true, tray: ['Bookmark', 'Bookmark only'] });
    const first = tray.firstChild;
    over(a2);
    expect(tray.firstChild).toBe(first);
    over(b);
    expect(state()).toMatchObject({ at: ['22px', '168px'], size: '48px', pulse: true });
    expect(state()).toMatchObject({ labels: false, tray: ['Later'] });
    expect(btn.textContent).toBe('👻');
    over(a);
    expect(state()).toEqual(before);

    // An open tray that follows the pointer to another feed's item offers that feed's actions.
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    over(b);
    expect(gb.trayOpen).toBe(true);
    expect(btn.classList.contains('close')).toBe(true);
    expect(names()).toEqual(['Later']);
    (tray.querySelector('.gb') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(onAction).toHaveBeenCalledWith(b, 'later'));
    gb.destroy();
  });

  it('closes an open tray on an item whose feed has none', () => {
    document.body.innerHTML = '<p class="item"></p><p class="item"></p>';
    const [a, b] = [...document.querySelectorAll('.item')] as [Element, Element];
    const looks = [{ tray: TRAY }, { tray: [] }] as const;
    const gb = mountGhostButton(document, {
      resolve: (el) => el.closest('.item') ?? undefined,
      look: (el) => ({ tray: [...looks[el === a ? 0 : 1].tray] }),
      onGhost: vi.fn(),
    });
    const btn = gb.host.shadowRoot?.querySelector('.btn') as HTMLButtonElement;
    over(a);
    btn.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(gb.trayOpen).toBe(true);
    over(b);
    expect(gb.trayOpen).toBe(false);
    expect(btn.classList.contains('close')).toBe(false);
    expect(btn.hasAttribute('aria-haspopup')).toBe(false);
    expect(btn.title).toBe('Ghostify');
    expect(gb.target).toBe(b);
    gb.destroy();
  });

  it('does nothing on a long press without a tray', async () => {
    const { gb, btn } = setup();
    over(document.querySelector('.item') as Element);
    const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    btn.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
    expect(gb.trayOpen).toBe(false);
    gb.destroy();
  });
});
