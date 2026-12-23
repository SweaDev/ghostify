import {
  BUTTON_CSS,
  EDGE,
  glyphSvg,
  LABEL_CSS,
  labelBelow,
  labelVars,
  motionClasses,
  styleVars,
} from '../look/button-look';
import { clickMs } from '../look/button-motion';
import { CLOSE_GLYPH_SVG } from '../look/ghost-art';
import { DEFAULT_ACTIONS } from '../store/actions';
import { type ButtonStyle, DEFAULT_BUTTON_STYLE } from '../store/button-style';
import { BUTTON, type Glyph, resolveGlyph } from '../store/glyph';
import { DEFAULT_LABEL_STYLE, type LabelStyle } from '../store/label-style';
import { type ButtonPlacement, DEFAULT_SETTINGS } from '../store/settings';
import { anchorHost, covered, toHost } from './anchor';
import { focusVisible, labelReveal } from './label-reveal';

/** The minimum gap the tray keeps from the viewport edge. */
export { EDGE };

/** The gap between the ghost button and its tray, and between tray buttons. */
export const GAP = 6;

/**
 * Where the ghost button sits on an item's rectangle, in viewport px. It rides with the item, so
 * it scrolls out of view (or under the site's header) with the item's edge.
 */
export function buttonSpot(
  r: DOMRect,
  { corner, vertical, horizontal }: ButtonPlacement,
  size: number,
): { top: number; left: number } {
  const top = corner.startsWith('top') ? r.top + vertical : r.bottom - vertical - size;
  const left = corner.endsWith('left') ? r.left + horizontal : r.right - horizontal - size;
  return { top, left };
}

/**
 * The ghost button's spot as CSS offsets inside the item's own box (for a layer in the item):
 * the same corner and distances as `buttonSpot`, with nothing to measure.
 */
export function buttonInset({ corner, vertical, horizontal }: ButtonPlacement): {
  [side in 'top' | 'bottom' | 'left' | 'right']?: string;
} {
  return {
    [corner.startsWith('top') ? 'top' : 'bottom']: `${vertical}px`,
    [corner.endsWith('left') ? 'left' : 'right']: `${horizontal}px`,
  };
}

/** Item mist thickens before removal, then lifts off the reflowed feed. */
const VANISH_MS = 320;
const LIFT_MS = 420;

const CSS = `
:host { all: initial; }
${BUTTON_CSS}
${LABEL_CSS}
.btn { position: absolute; z-index: 2147483646; display: none; }
.btn.on { display: block; }
.btn.covered, .tray.covered { visibility: hidden; }
.tray {
  position: absolute; z-index: 2147483646; display: none; gap: ${GAP}px;
}
.tray.open { display: flex; }
.tray.left { flex-direction: row-reverse; }
.tray .gb { animation: none; }
.aura {
  position: absolute; z-index: 2147483645; display: none; pointer-events: none; border-radius: 10px;
  background: linear-gradient(180deg, rgba(244,242,255,.22), rgba(183,164,255,.14));
  box-shadow: 0 0 0 1px rgba(183,164,255,.55), 0 0 32px 6px rgba(124,92,255,.35), inset 0 0 44px rgba(183,164,255,.4);
  backdrop-filter: grayscale(.55) brightness(1.04);
}
.aura.haunt, .aura.vanish, .aura.lift { display: block; }
.aura.haunt { animation: haunt .3s ease-out both, shimmer 2.2s ease-in-out .3s infinite; }
.aura.vanish { animation: mist .32s ease-in forwards; }
.aura.lift { animation: lift .42s ease-out forwards; }
@media (prefers-reduced-motion: reduce) {
  .aura.haunt, .aura.vanish, .aura.lift { animation: none; transition: none; }
}
@keyframes haunt { from { opacity: 0; } to { opacity: 1; } }
@keyframes shimmer { 0%, 100% { opacity: 1; } 50% { opacity: .7; } }
@keyframes mist {
  to {
    background: linear-gradient(180deg, rgba(244,242,255,.8), rgba(214,204,255,.72));
    backdrop-filter: grayscale(1) blur(8px);
    box-shadow: 0 0 0 1px rgba(183,164,255,.3), 0 0 48px 14px rgba(124,92,255,.3), inset 0 0 60px rgba(255,255,255,.6);
  }
}
@keyframes lift {
  from {
    background: linear-gradient(180deg, rgba(244,242,255,.8), rgba(214,204,255,.72));
    backdrop-filter: grayscale(1) blur(8px);
  }
  to { opacity: 0; transform: translateY(-24px) scaleY(.85); filter: blur(6px); backdrop-filter: none; }
}
.toast {
  position: fixed; z-index: 2147483647; left: 50%; bottom: 24px; transform: translateX(-50%);
  display: flex; gap: 12px; align-items: center; padding: 10px 14px; border-radius: 12px;
  font: 500 13px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #f4f2ff; background: #1e1b4b; box-shadow: 0 10px 30px rgba(0,0,0,.3);
}
.toast button {
  font: inherit; color: #b7a4ff; background: none; border: 0; cursor: pointer; padding: 0;
}
`;

/** One button of the long-press tray. */
export interface TrayAction {
  id: string;
  label: string;
  /** It hides the item (the item mists away); else the item stays. */
  hides: boolean;
  /** What the button shows; the ghost button's glyph when unset. */
  glyph?: Glyph;
}

/** How the ghost button is on an item: its feed's look (unset parts: the built-in ones). */
export interface ButtonLook {
  /** Corner and margins of the button on the item. */
  placement?: ButtonPlacement;
  style?: ButtonStyle;
  /** Tray label look. */
  label?: LabelStyle;
  /** The long-press tray (none: a long press does nothing). */
  tray?: TrayAction[];
}

export interface GhostButtonOptions {
  /** The feed item element for an element under the pointer, if any. */
  resolve(el: Element): Element | undefined;
  /** The button's look on an item element; the same object for the same look. */
  look?(target: Element): ButtonLook;
  onGhost(target: Element): void | Promise<void>;
  onAction?(target: Element, actionId: string): void | Promise<void>;
  /** How long a press opens the tray, in ms. */
  longPressMs?: number;
}

const PLAIN_LOOK: ButtonLook = {};

export interface GhostButton {
  host: HTMLElement;
  /** Currently targeted item element. */
  readonly target: Element | undefined;
  /** The tray is open. */
  readonly trayOpen: boolean;
  hide(): void;
  toast(message: string, action?: { label: string; run(): void }, ms?: number): void;
  destroy(): void;
}

/**
 * One floating ghost button over the hovered feed item, in the look of its feed, plus an aura overlay that haunts the
 * item while the button is hovered and mists it away on click. Never touches feed nodes.
 */
export function mountGhostButton(doc: Document, opts: GhostButtonOptions): GhostButton {
  const host = doc.createElement('div');
  host.setAttribute('data-ghostify', '');
  anchorHost(host);
  const root = host.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = CSS;
  const btn = doc.createElement('button');
  btn.className = 'btn gb';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Ghostify this item');
  const aura = doc.createElement('div');
  aura.className = 'aura';
  const tray = doc.createElement('div');
  tray.className = 'tray';
  tray.setAttribute('role', 'menu');
  tray.setAttribute('aria-label', 'Ghostify actions');
  root.append(style, aura, btn, tray);
  doc.documentElement.append(host);

  /** The look the button wears now: that of the last item it was shown on. */
  let worn: ButtonLook | undefined;
  let look = DEFAULT_BUTTON_STYLE;
  let label = DEFAULT_LABEL_STYLE;
  let placement = DEFAULT_SETTINGS.ui.ghostButton;
  let size = look.size;
  let trayActions: TrayAction[] = [];
  let items: HTMLButtonElement[] = [];
  const reveal = labelReveal();

  let target: Element | undefined;
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let busy = false;
  let trayOpen = false;
  /** The ghost button is hovered or focused; the tray button hovered, focused or tapped. */
  let overBtn = false;
  let overTray: Element | undefined;
  let pressTimer: ReturnType<typeof setTimeout> | undefined;
  /** The click that ends a long press only opens the tray. */
  let swallowClick = false;
  const reduced = () => !!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, reduced() ? 0 : ms));

  /** Shows the button as the tray's muted × (on) or as Ghostify again (off). */
  const asClose = (on: boolean) => {
    btn.classList.toggle('close', on);
    btn.innerHTML = on ? CLOSE_GLYPH_SVG : glyphSvg(look.glyph);
    btn.title = on ? 'Hide actions' : items.length ? 'Ghostify (long-press for more)' : 'Ghostify';
    btn.setAttribute('aria-label', on ? 'Hide actions' : 'Ghostify this item');
  };
  const trayButton = (a: TrayAction) => {
    const slot = doc.createElement('div');
    slot.className = 'slot';
    const lbl = doc.createElement('span');
    lbl.className = 'lbl';
    lbl.textContent = a.label;
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'gb tb';
    b.title = a.label;
    b.dataset.action = a.id;
    b.setAttribute('role', 'menuitem');
    b.setAttribute('aria-label', a.label);
    b.innerHTML = glyphSvg(resolveGlyph(a.glyph ?? BUTTON, look.glyph));
    slot.append(lbl, b);
    tray.append(slot);
    if (label.show) reveal.add(slot, b);
    for (const t of ['pointerenter', 'pointerdown'])
      b.addEventListener(t, () => hauntTray(b, true));
    // Only keyboard focus haunts: the tray focuses its first button when it opens.
    b.addEventListener('focus', () => focusVisible(b) && hauntTray(b, true));
    for (const t of ['pointerleave', 'blur']) b.addEventListener(t, () => hauntTray(b, false));
    return b;
  };
  /** Dresses the button and its tray for the items of a feed; nothing to do in the same look. */
  const wear = (next: ButtonLook) => {
    if (next === worn) return;
    worn = next;
    btn.classList.remove(...motionClasses(look).split(' '));
    look = next.style ?? DEFAULT_BUTTON_STYLE;
    label = next.label ?? DEFAULT_LABEL_STYLE;
    placement = next.placement ?? DEFAULT_SETTINGS.ui.ghostButton;
    trayActions = next.tray ?? [];
    size = look.size;
    btn.classList.add(...motionClasses(look).split(' '));
    for (const [k, v] of Object.entries(styleVars(look))) btn.style.setProperty(k, v);
    const vars: Record<string, string> = { ...styleVars(look), ...labelVars(label) };
    for (const [k, v] of Object.entries(vars)) tray.style.setProperty(k, v);
    tray.classList.toggle('nolabels', !label.show);
    reveal.reset();
    overTray = undefined;
    tray.replaceChildren();
    items = trayActions.map(trayButton);
    if (items.length) {
      btn.setAttribute('aria-haspopup', 'menu');
      btn.setAttribute('aria-expanded', String(trayOpen));
    } else {
      closeTray();
      btn.removeAttribute('aria-haspopup');
      btn.removeAttribute('aria-expanded');
    }
    asClose(trayOpen);
  };

  // Placed in document coordinates, so the page's own scrolling carries them along.
  const place = () => {
    if (!target?.isConnected) return hide();
    const r = target.getBoundingClientRect();
    const { top, left } = buttonSpot(r, placement, size);
    const at = toHost(host, top, left);
    btn.style.top = `${at.top}px`;
    btn.style.left = `${at.left}px`;
    // Under the site's header or menus with its item, the button hides like the item.
    const hid = covered(doc, target, left + size / 2, top + size / 2);
    btn.classList.toggle('covered', hid);
    tray.classList.toggle('covered', hid);
    if (trayOpen) placeTray(top, left, placement.corner.endsWith('right'));
    const box = toHost(host, r.top, r.left);
    Object.assign(aura.style, {
      top: `${box.top}px`,
      left: `${box.left}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    });
  };
  /** Beside the button, away from the item's edge (flipped when it would leave the viewport). */
  const placeTray = (top: number, left: number, toLeft: boolean) => {
    const vw = doc.defaultView?.innerWidth ?? doc.documentElement.clientWidth;
    const w = tray.getBoundingClientRect().width;
    const fitsRight = left + size + GAP + w <= vw - EDGE;
    const fitsLeft = left - GAP - w >= EDGE;
    const goLeft = toLeft ? fitsLeft || !fitsRight : !fitsRight && fitsLeft;
    tray.classList.toggle('left', goLeft);
    const at = toHost(host, top, goLeft ? left - GAP - w : left + size + GAP);
    tray.style.left = `${at.left}px`;
    // The buttons line up with the ghost button; labels float on their side (flipped when the
    // window edge leaves no room), so they never change the buttons' spacing.
    tray.style.top = `${at.top}px`;
    const vh = doc.defaultView?.innerHeight ?? doc.documentElement.clientHeight;
    tray.classList.toggle('below', labelBelow(label, top, size, vh));
  };
  const openTray = (focus = false) => {
    if (!items.length || !target || busy) return;
    trayOpen = true;
    tray.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    asClose(true);
    place();
    if (focus) items[0]?.focus();
  };
  const closeTray = () => {
    if (!trayOpen) return;
    trayOpen = false;
    reveal.reset();
    overTray = undefined;
    haunt();
    tray.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    asClose(false);
  };
  const show = (el: Element) => {
    if (el === target && btn.classList.contains('on')) return place();
    target = el;
    wear(opts.look?.(el) ?? PLAIN_LOOK);
    aura.classList.remove('haunt');
    // Restart the rise-in animation for each newly hovered item.
    btn.classList.remove('on');
    void btn.offsetWidth;
    btn.classList.add('on');
    place();
  };
  function hide() {
    closeTray();
    target = undefined;
    btn.classList.remove('on', 'out');
    aura.classList.remove('haunt', 'vanish', 'lift');
  }
  const haunt = () => {
    if (look.aura && !busy && target) aura.classList.toggle('haunt', overBtn || !!overTray);
  };
  const hauntBtn = (on: boolean) => {
    overBtn = on;
    haunt();
  };
  const hauntTray = (b: HTMLElement, on: boolean) => {
    if (on) overTray = b;
    // A tapped (selected) tray button keeps the item haunted after the finger lifts.
    else if (overTray === b && !b.parentElement?.classList.contains('sel')) overTray = undefined;
    haunt();
  };

  const onOver = (e: Event) => {
    if (busy || e.composedPath().includes(host)) return;
    const el = e.target instanceof Element ? opts.resolve(e.target) : undefined;
    // An open tray follows the pointer to another item, and stays put elsewhere on the page.
    if (trayOpen) {
      if (el && el !== target) show(el);
      return;
    }
    if (el) show(el);
    else if (!overTarget(e)) hide();
  };
  // Hover overlays outside the item (e.g. YouTube's inline preview player) keep the button.
  const overTarget = (e: Event) => {
    if (!target?.isConnected || !(e instanceof MouseEvent)) return false;
    const r = target.getBoundingClientRect();
    return (
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    );
  };
  let frame = 0;
  // Scroll fires many times per frame; reposition at most once per frame.
  const onScroll = () => {
    if (!target || busy || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      place();
    });
  };
  /** Plays the click out, then runs `act` on the item (the mist only when it hides the item). */
  const fire = async (act: (el: Element) => void | Promise<void>, hides: boolean) => {
    const el = target;
    if (!el || busy) return;
    closeTray();
    busy = true;
    const mist = look.aura && hides;
    btn.classList.add('out');
    aura.classList.remove('haunt');
    if (mist) aura.classList.add('vanish');
    // Without the mist, the item goes once the click animation (if any) has played.
    await wait(mist ? VANISH_MS : clickMs(look.click));
    try {
      // The action removes the item synchronously; the mist then lifts off whatever reflows in.
      const done = act(el);
      if (mist) aura.classList.replace('vanish', 'lift');
      await Promise.all([done, wait(mist ? LIFT_MS : 0)]);
    } finally {
      busy = false;
      hide();
    }
  };
  const onClick = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    if (swallowClick) {
      swallowClick = false;
      return;
    }
    if (trayOpen) return closeTray();
    void fire(opts.onGhost, true);
  };
  const onTrayClick = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    const b = (e.target as Element).closest<HTMLElement>('[data-action]');
    // A tap on a button whose label wasn't showing only reveals it; the next tap runs it.
    if (!b || reveal.swallow(b)) return;
    const a = trayActions.find((x) => x.id === b.dataset.action);
    if (a) void fire((el) => opts.onAction?.(el, a.id), a.hides);
  };
  const cancelPress = () => {
    clearTimeout(pressTimer);
    pressTimer = undefined;
  };
  const onPressStart = (e: PointerEvent) => {
    if (e.button !== 0 || !items.length) return;
    swallowClick = false;
    cancelPress();
    pressTimer = setTimeout(() => {
      pressTimer = undefined;
      swallowClick = true;
      openTray();
    }, opts.longPressMs ?? DEFAULT_ACTIONS.longPressMs);
  };
  const onContextMenu = (e: Event) => {
    if (!items.length) return;
    e.preventDefault();
    openTray(true);
  };
  const OPEN_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ContextMenu']);
  const onButtonKey = (e: KeyboardEvent) => {
    if (!OPEN_KEYS.has(e.key) || !items.length) return;
    e.preventDefault();
    openTray(true);
  };
  const onTrayKey = (e: KeyboardEvent) => {
    const i = items.indexOf(e.target as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      closeTray();
      btn.focus();
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && i >= 0) {
      e.preventDefault();
      // Arrows follow the screen: the tray runs right to left when it opens on the left.
      const step = (e.key === 'ArrowRight') !== tray.classList.contains('left') ? 1 : -1;
      items[(i + step + items.length) % items.length]?.focus();
    }
  };
  const onDocDown = (e: Event) => {
    if (trayOpen && !e.composedPath().includes(host)) closeTray();
  };
  const onDocKey = (e: KeyboardEvent) => {
    if (trayOpen && e.key === 'Escape') closeTray();
  };

  doc.addEventListener('pointerover', onOver, { passive: true });
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  doc.defaultView?.addEventListener('resize', onScroll, { passive: true });
  btn.addEventListener('click', onClick);
  btn.addEventListener('pointerdown', onPressStart);
  for (const t of ['pointerup', 'pointerleave', 'pointercancel'])
    btn.addEventListener(t, cancelPress);
  btn.addEventListener('contextmenu', onContextMenu);
  btn.addEventListener('keydown', onButtonKey);
  tray.addEventListener('click', onTrayClick);
  tray.addEventListener('keydown', onTrayKey);
  doc.addEventListener('pointerdown', onDocDown, true);
  doc.addEventListener('keydown', onDocKey);
  btn.addEventListener('pointerenter', () => hauntBtn(true));
  btn.addEventListener('pointerleave', () => hauntBtn(false));
  btn.addEventListener('focus', () => hauntBtn(true));
  btn.addEventListener('blur', () => hauntBtn(false));
  wear(PLAIN_LOOK);

  return {
    host,
    get target() {
      return target;
    },
    get trayOpen() {
      return trayOpen;
    },
    hide,
    toast(message, action, ms = 5000) {
      root.querySelector('.toast')?.remove();
      clearTimeout(toastTimer);
      const t = doc.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      t.append(message);
      if (action) {
        const b = doc.createElement('button');
        b.type = 'button';
        b.textContent = action.label;
        b.addEventListener('click', () => {
          t.remove();
          action.run();
        });
        t.append(b);
      }
      root.append(t);
      toastTimer = setTimeout(() => t.remove(), ms);
    },
    destroy() {
      clearTimeout(toastTimer);
      cancelPress();
      doc.removeEventListener('pointerdown', onDocDown, true);
      doc.removeEventListener('keydown', onDocKey);
      cancelAnimationFrame(frame);
      doc.removeEventListener('pointerover', onOver);
      doc.removeEventListener('scroll', onScroll, { capture: true });
      doc.defaultView?.removeEventListener('resize', onScroll);
      host.remove();
    },
  };
}
