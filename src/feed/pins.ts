import {
  BUTTON_CSS,
  glyphSvg,
  LABEL_CSS,
  labelBelow,
  labelVars,
  styleVars,
} from '../look/button-look';
import { DEFAULT_BUTTON_STYLE } from '../store/button-style';
import { BUTTON, type Glyph, resolveGlyph } from '../store/glyph';
import { DEFAULT_LABEL_STYLE, type LabelStyle } from '../store/label-style';
import { type ButtonPlacement, DEFAULT_SETTINGS } from '../store/settings';
import { anchorHost, covered, toHost } from './anchor';
import { type ButtonLook, buttonSpot } from './ghost-button';
import { labelReveal } from './label-reveal';

const CSS = `
:host { all: initial; }
${BUTTON_CSS}
${LABEL_CSS}
.slot { position: absolute; z-index: 2147483647; }
.slot.off, :host(.hidden) .slot { display: none; }
.gb { animation: none; opacity: 1; }`;

export interface PinsOptions {
  /** A pinned button was clicked (its action runs again, which removes it). */
  onClick(id: string, actionId: string): void;
}

/** A pinned button on its item, with what placing it needs. */
interface Pin {
  el: Element;
  slot: HTMLElement;
  placement: ButtonPlacement;
  size: number;
  label: LabelStyle;
}

export interface Pins {
  /** Pins `action`'s button on an item element, in `look` (again: moves it to a new element). */
  set(
    id: string,
    el: Element,
    action: { id: string; label: string; glyph?: Glyph },
    look?: ButtonLook,
  ): void;
  remove(id: string): void;
  has(id: string): boolean;
  /** Hides every pin (e.g. while the picker runs). */
  hidden(on: boolean): void;
  destroy(): void;
}

/**
 * The buttons of actions that left an item on the site (e.g. Bookmark only), always shown on it
 * at the ghost button's own spot and in its look there, in place of the ghost button.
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
  const pins = new Map<string, Pin>();
  const reveal = labelReveal();

  const place = ({ el, slot, placement, size, label }: Pin) => {
    const r = el.getBoundingClientRect();
    const vh = doc.defaultView?.innerHeight ?? doc.documentElement.clientHeight;
    const off = !el.isConnected || r.bottom < 0 || r.top > vh || (!r.width && !r.height);
    const { top, left } = buttonSpot(r, placement, size);
    // Under the site's header or menus with its item, the pin hides like the item.
    const half = size / 2;
    slot.classList.toggle('off', off || covered(doc, el, left + half, top + half));
    if (off) return;
    // Document coordinates: the page's own scrolling carries the pin along.
    const at = toHost(host, top, left);
    slot.style.left = `${at.left}px`;
    slot.style.top = `${at.top}px`;
    // The label floats on its side of the button (flipped when the window edge leaves no room).
    slot.classList.toggle('below', labelBelow(label, top, size, vh));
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
      for (const p of pins.values()) place(p);
    });
  };
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  doc.defaultView?.addEventListener('resize', onScroll, { passive: true });

  const remove = (id: string) => {
    pins.get(id)?.slot.remove();
    pins.delete(id);
  };

  return {
    set(id, el, action, look = {}) {
      remove(id);
      const style = look.style ?? DEFAULT_BUTTON_STYLE;
      const label = look.label ?? DEFAULT_LABEL_STYLE;
      const vars: Record<string, string> = { ...styleVars(style), ...labelVars(label) };
      const slot = doc.createElement('div');
      slot.className = `slot${label.show ? '' : ' nolabels'}`;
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
      b.innerHTML = glyphSvg(resolveGlyph(action.glyph ?? BUTTON, style.glyph));
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // A tap on a pin whose label wasn't showing only reveals it; the next tap undoes.
        if (reveal.swallow(b)) return;
        opts.onClick(id, action.id);
      });
      slot.append(lbl, b);
      root.append(slot);
      if (label.show) reveal.add(slot, b);
      const placement = look.placement ?? DEFAULT_SETTINGS.ui.ghostButton;
      const pin = { el, slot, placement, size: style.size, label };
      pins.set(id, pin);
      place(pin);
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
