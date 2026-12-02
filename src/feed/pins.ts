import { type ButtonStyle, DEFAULT_BUTTON_STYLE } from '../store/button-style';
import { DEFAULT_LABEL_STYLE, type LabelStyle } from '../store/label-style';
import { type ButtonPlacement, DEFAULT_SETTINGS } from '../store/settings';
import {
  BUTTON_CSS,
  glyphSvg,
  LABEL_CSS,
  labelBelow,
  labelVars,
  styleVars,
} from '../ui/button-look';
import { anchorHost, covered, toHost } from './anchor';
import { buttonSpot } from './ghost-button';
import { labelReveal } from './label-reveal';

const CSS = `
:host { all: initial; }
${BUTTON_CSS}
${LABEL_CSS}
.slot { position: absolute; z-index: 2147483647; }
.slot.off, :host(.hidden) .slot { display: none; }
.gb { animation: none; opacity: 1; }`;

export interface PinsOptions {
  placement?: ButtonPlacement;
  style?: ButtonStyle;
  label?: LabelStyle;
  /** A pinned button was clicked (its action runs again, which removes it). */
  onClick(id: string, actionId: string): void;
}

export interface PinOptions {
  /** The label always shows (when labels are on), not only on hover or a first tap. */
  always?: boolean;
  /** Runs on click instead of `PinsOptions.onClick`. */
  onClick?(): void;
}

export interface Pins {
  /** Pins `action`'s button on an item element (again: moves it to a new element). */
  set(id: string, el: Element, action: { id: string; label: string }, o?: PinOptions): void;
  remove(id: string): void;
  has(id: string): boolean;
  /** Hides every pin (e.g. while the picker runs). */
  hidden(on: boolean): void;
  destroy(): void;
}

/**
 * The buttons of actions that left an item on the site (e.g. Bookmark only), always shown on it
 * at the ghost button's own spot (above the veil), in place of the ghost button.
 */
export function mountPins(doc: Document, opts: PinsOptions): Pins {
  const host = doc.createElement('div');
  host.setAttribute('data-ghostify-pins', '');
  anchorHost(host);
  const root = host.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = CSS;
  root.append(style);
  doc.documentElement.append(host);
  const look = opts.style ?? DEFAULT_BUTTON_STYLE;
  const label = opts.label ?? DEFAULT_LABEL_STYLE;
  const placement = opts.placement ?? DEFAULT_SETTINGS.ui.ghostButton;
  const vars: Record<string, string> = { ...styleVars(look), ...labelVars(label) };
  const pins = new Map<string, { el: Element; slot: HTMLElement }>();
  const reveal = labelReveal(label.show);

  const place = (el: Element, slot: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const vh = doc.defaultView?.innerHeight ?? doc.documentElement.clientHeight;
    const off = !el.isConnected || r.bottom < 0 || r.top > vh || (!r.width && !r.height);
    const { top, left } = buttonSpot(r, placement, look.size);
    // Under the site's header or menus with its item, the pin hides like the item.
    const half = look.size / 2;
    slot.classList.toggle('off', off || covered(doc, el, left + half, top + half));
    if (off) return;
    // Document coordinates: the page's own scrolling carries the pin along.
    const at = toHost(host, top, left);
    slot.style.left = `${at.left}px`;
    slot.style.top = `${at.top}px`;
    // The label floats on its side of the button (flipped when the window edge leaves no room).
    slot.classList.toggle('below', labelBelow(label, top, look.size, vh));
  };

  // A press outside the pins hides a label a tap revealed.
  const onDocDown = (e: Event) => {
    if (!e.composedPath().includes(host)) reveal.reset();
  };
  doc.addEventListener('pointerdown', onDocDown, true);

  let frame = 0;
  const onScroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      for (const p of pins.values()) place(p.el, p.slot);
    });
  };
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  doc.defaultView?.addEventListener('resize', onScroll, { passive: true });

  const remove = (id: string) => {
    pins.get(id)?.slot.remove();
    pins.delete(id);
  };

  return {
    set(id, el, action, o = {}) {
      remove(id);
      const slot = doc.createElement('div');
      slot.className = `slot${label.show ? '' : ' nolabels'}${o.always ? ' show' : ''}`;
      for (const [k, v] of Object.entries(vars)) slot.style.setProperty(k, v);
      const lbl = doc.createElement('span');
      lbl.className = 'lbl';
      lbl.textContent = action.label;
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'gb';
      b.title = `${action.label} (click to undo)`;
      b.setAttribute('aria-label', `${action.label}: click to undo`);
      b.setAttribute('aria-pressed', 'true');
      b.innerHTML = glyphSvg(look.glyph);
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // A tap on a pin whose label wasn't showing only reveals it; the next tap undoes.
        if (reveal.swallow(b)) return;
        if (o.onClick) o.onClick();
        else opts.onClick(id, action.id);
      });
      slot.append(lbl, b);
      root.append(slot);
      // An always-shown label needs no reveal: every press runs the pin.
      if (!o.always) reveal.add(slot, b);
      pins.set(id, { el, slot });
      place(el, slot);
    },
    remove,
    has: (id) => pins.has(id),
    hidden(on) {
      host.classList.toggle('hidden', on);
      if (!on) onScroll();
    },
    destroy() {
      cancelAnimationFrame(frame);
      doc.removeEventListener('pointerdown', onDocDown, true);
      doc.removeEventListener('scroll', onScroll, { capture: true });
      doc.defaultView?.removeEventListener('resize', onScroll);
      host.remove();
    },
  };
}
