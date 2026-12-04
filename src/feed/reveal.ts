import { type ItemOverlay, overlayItem } from 'feedgrab/overlay';
import { HIGHLIGHT_CSS, undoSide, veilVars } from '../sites/highlight';
import { type ButtonStyle, DEFAULT_BUTTON_STYLE } from '../store/button-style';
import type { ItemState } from '../store/db';
import { DEFAULT_LABEL_STYLE, type LabelStyle } from '../store/label-style';
import { type ButtonPlacement, DEFAULT_SETTINGS } from '../store/settings';
import { DEFAULT_VEIL_STYLE, type VeilStyle } from '../store/veil-style';
import {
  BUTTON_CSS,
  glyphSvg,
  LABEL_CSS,
  labelRoom,
  labelVars,
  styleVars,
} from '../ui/button-look';
import { buttonInset } from './ghost-button';

/** The veil's label for each list a hidden item can be in. */
export const STATE_LABEL: Record<ItemState, string> = {
  ghost: 'Ghostified',
  bookmark: 'Bookmarked',
  later: 'Later',
  snoozed: 'Snoozed',
  viewed: 'Viewed',
};

const PICKING_ATTR = 'data-ghostify-picking';
const PICKING_EVENT = 'ghostify:picking';

/**
 * Tells the page's feed runtime (another content script on the same document) that the
 * picker started or stopped, so it shows or hides ghostified items.
 */
export function setPicking(doc: Document, active: boolean): void {
  doc.documentElement.toggleAttribute(PICKING_ATTR, active);
  doc.dispatchEvent(new CustomEvent(PICKING_EVENT));
}

export const isPicking = (doc: Document) => doc.documentElement.hasAttribute(PICKING_ATTR);

/** Calls `cb` with the picking state whenever it changes; returns an unsubscribe. */
export function onPicking(doc: Document, cb: (active: boolean) => void): () => void {
  const listener = () => cb(isPicking(doc));
  doc.addEventListener(PICKING_EVENT, listener);
  return () => doc.removeEventListener(PICKING_EVENT, listener);
}

/** A veiled item; with `undo`, it gets a button at the ghost button's spot that runs it. */
export interface VeilItem {
  el: Element;
  state?: ItemState;
  undo?: { label: string; onClick(): void };
}

export interface VeilOptions {
  /** Where the undo button sits (the ghost button's spot). */
  placement?: ButtonPlacement;
  style?: ButtonStyle;
  label?: LabelStyle;
  /** How the veil itself looks. */
  look?: VeilStyle;
}

export interface Veil {
  /**
   * Veils these items, each labelled with its list (unset: Ghostified), or unlabelled when
   * `labelled` is false (its undo button already names the list).
   */
  set(items: VeilItem[], labelled?: boolean): void;
  destroy(): void;
}

const UNDO_CSS = `
${BUTTON_CSS}
${LABEL_CSS}
.slot { position: absolute; pointer-events: auto; }
.gb { animation: none; opacity: 1; }`;

/** Events a press on the undo button keeps from the site (a card link must not open). */
const SWALLOW = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart'];

/**
 * Whether the undo button's label goes below it. The label stays inside the item when `flip`
 * is on: a button closer to the item's top (or bottom) edge than the label needs turns it.
 */
function undoBelow(l: LabelStyle, p: ButtonPlacement): boolean {
  const tight = l.flip && p.vertical < labelRoom(l);
  return p.corner.startsWith('top')
    ? l.position === 'below' || tight
    : l.position === 'below' && !tight;
}

/**
 * Blurred boxes labelled with the item's list, each in a layer feedgrab puts inside its item
 * (`overlayItem`): it covers the item in any layout, scrolls with it and stays under the site's
 * headers and menus. With Show hidden, the item's undo button lives in the same layer, and the
 * veil keeps the pointer from the post.
 */
export function veil(doc: Document, opts: VeilOptions = {}): Veil {
  const placement = opts.placement ?? DEFAULT_SETTINGS.ui.ghostButton;
  const look = opts.style ?? DEFAULT_BUTTON_STYLE;
  const label = opts.label ?? DEFAULT_LABEL_STYLE;
  const vars: Record<string, string> = {
    ...styleVars(look),
    ...labelVars(label),
    ...buttonInset(placement),
  };
  const boxVars = Object.entries(veilVars(opts.look ?? DEFAULT_VEIL_STYLE));
  const layers = new Map<Element, { layer: ItemOverlay; key: string }>();
  /** The latest undo of each item, so a redraw isn't needed when only the callback changes. */
  const undos = new Map<Element, () => void>();

  const undoButton = (text: string, el: Element) => {
    const slot = doc.createElement('div');
    slot.className = `slot show ${undoSide(placement)}${label.show ? '' : ' nolabels'}${
      undoBelow(label, placement) ? ' below' : ''
    }`;
    for (const [k, v] of Object.entries(vars)) slot.style.setProperty(k, v);
    const lbl = doc.createElement('span');
    lbl.className = 'lbl';
    lbl.textContent = text;
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'gb';
    b.title = `${text} (click to undo)`;
    b.setAttribute('aria-label', `${text}: click to undo`);
    b.setAttribute('aria-pressed', 'true');
    b.innerHTML = glyphSvg(look.glyph);
    for (const type of SWALLOW)
      b.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type !== 'click') return;
        e.preventDefault();
        undos.get(el)?.();
      });
    slot.append(lbl, b);
    return slot;
  };

  const draw = (el: Element, { root }: ItemOverlay, text?: string, undo?: string) => {
    const box = doc.createElement('div');
    box.className = 'hl ghost';
    for (const [k, v] of boxVars) box.style.setProperty(k, v);
    if (text) {
      const tag = doc.createElement('span');
      tag.className = 'hl-label';
      tag.textContent = text;
      box.append(tag);
    }
    const style = doc.createElement('style');
    style.textContent = undo === undefined ? HIGHLIGHT_CSS : HIGHLIGHT_CSS + UNDO_CSS;
    root.replaceChildren(style, box);
    if (undo !== undefined) root.append(undoButton(undo, el));
  };

  return {
    set(items, labelled = true) {
      const want = new Set(items.map((i) => i.el));
      for (const [el, { layer }] of layers)
        if (!want.has(el)) {
          layer.remove();
          layers.delete(el);
          undos.delete(el);
        }
      for (const { el, state, undo } of items) {
        const text = labelled ? STATE_LABEL[state ?? 'ghost'] : undefined;
        const key = `${text ?? ''}|${undo ? `undo:${undo.label}` : ''}`;
        if (undo) undos.set(el, undo.onClick);
        else undos.delete(el);
        let held = layers.get(el);
        if (held) held.layer.sync();
        else {
          held = { layer: overlayItem(el, { attr: 'data-ghostify-veil' }), key: '' };
          layers.set(el, held);
        }
        // Under Show hidden (an undo button), the veil keeps hovers and clicks from the post; the
        // picker's veil lets them through to pick feeds.
        held.layer.block(!!undo);
        if (held.key === key) continue;
        held.key = key;
        draw(el, held.layer, text, undo?.label);
      }
    },
    destroy() {
      for (const { layer } of layers.values()) layer.remove();
      layers.clear();
      undos.clear();
    },
  };
}
