import { type ItemOverlay, overlayItem } from 'feedgrab/overlay';
import { HIGHLIGHT_CSS, undoSide, veilFilter, veilVars } from '../sites/highlight';
import { DEFAULT_BUTTON_STYLE } from '../store/button-style';
import { BUTTON, type Glyph, resolveGlyph } from '../store/glyph';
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
import { type ButtonLook, buttonInset } from './ghost-button';

const PICKING_EVENT = 'ghostify:picking';
/**
 * The picking state lives in the content scripts' own world (they share one per frame), where the
 * page can't reach; the DOM event only says "look again", so a page firing it changes nothing.
 */
const PICKING = Symbol.for('ghostify.picking');
const pickingDocs = (): WeakSet<Document> => {
  const g = globalThis as { [PICKING]?: WeakSet<Document> };
  g[PICKING] ??= new WeakSet();
  return g[PICKING];
};

/**
 * Tells the page's feed runtime (another content script on the same document) that the
 * picker started or stopped, so it shows or hides ghostified items.
 */
export function setPicking(doc: Document, active: boolean): void {
  if (active) pickingDocs().add(doc);
  else pickingDocs().delete(doc);
  doc.dispatchEvent(new CustomEvent(PICKING_EVENT));
}

export const isPicking = (doc: Document) => pickingDocs().has(doc);

/** Calls `cb` with the picking state whenever it changes; returns an unsubscribe. */
export function onPicking(doc: Document, cb: (active: boolean) => void): () => void {
  let last = isPicking(doc);
  const listener = () => {
    const now = isPicking(doc);
    if (now === last) return;
    last = now;
    cb(now);
  };
  doc.addEventListener(PICKING_EVENT, listener);
  return () => doc.removeEventListener(PICKING_EVENT, listener);
}

/** A veiled item; with `undo`, it gets a button at the ghost button's spot that runs it. */
export interface VeilItem {
  el: Element;
  /** The name of the item's list (unset: Ghostified). */
  list?: string;
  /** How its veil looks and what it hides (its feed's style; the default veil when unset). */
  look?: VeilStyle;
  /** The ghost button's look, labels and spot on its feed, which its undo button takes. */
  button?: ButtonLook;
  /** Its button shows `glyph` (the list's; the ghost button's when unset). */
  undo?: { label: string; glyph?: Glyph; onClick(): void };
}

export interface VeilSetOptions {
  /** Label each box with its list (unset: Ghostified); off when its undo button names the list. */
  labelled?: boolean;
  /**
   * Showing hidden: no box at all, so the post shows in full and takes the pointer; only the
   * undo button stays, as its glyph without a label.
   */
  bare?: boolean;
}

export interface Veil {
  /** Veils these items (by default each in a blurred box labelled with its list). */
  set(items: VeilItem[], opts?: VeilSetOptions): void;
  destroy(): void;
}

const UNDO_CSS = `
${BUTTON_CSS}
${LABEL_CSS}
.slot { position: absolute; pointer-events: auto; }
.gb { animation: none; opacity: 1; }`;

type UndoLook = Required<Omit<ButtonLook, 'tray'>>;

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
 * headers and menus. Deep Veil also makes the item opaque, so the box's blur covers all of it where
 * the page would let text show through; Media Veil has the item's media filtered instead of the
 * box's backdrop, so its text stays sharp. Blurred, the item's undo button lives in the same layer, and the veil keeps
 * the pointer from the post; Showing hidden (`bare`), only that button is left.
 */
export function veil(doc: Document): Veil {
  const layers = new Map<Element, { layer: ItemOverlay; key: string }>();
  /** The latest undo of each item, so a redraw isn't needed when only the callback changes. */
  const undos = new Map<Element, () => void>();

  const undoButton = (
    el: Element,
    { label: text, glyph = BUTTON }: NonNullable<VeilItem['undo']>,
    { placement, style, label }: UndoLook,
    bare: boolean,
  ) => {
    const vars: Record<string, string> = {
      ...styleVars(style),
      ...labelVars(label),
      ...buttonInset(placement),
    };
    const slot = doc.createElement('div');
    slot.className = `slot show ${undoSide(placement)}${label.show && !bare ? '' : ' nolabels'}${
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
    b.innerHTML = glyphSvg(resolveGlyph(glyph, style.glyph));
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

  /** The blurred box, labelled with `text`. */
  const box = (veilStyle: VeilStyle, text?: string) => {
    const box = doc.createElement('div');
    box.className = 'hl ghost';
    for (const [k, v] of Object.entries(veilVars(veilStyle))) box.style.setProperty(k, v);
    if (text) {
      const tag = doc.createElement('span');
      tag.className = 'hl-label';
      tag.textContent = text;
      box.append(tag);
    }
    return box;
  };

  const draw = (
    { el, undo }: VeilItem,
    { root }: ItemOverlay,
    veilStyle: VeilStyle,
    button: UndoLook,
    text?: string,
    bare = false,
  ) => {
    const style = doc.createElement('style');
    style.textContent = undo === undefined ? HIGHLIGHT_CSS : HIGHLIGHT_CSS + UNDO_CSS;
    if (bare) root.replaceChildren(style);
    else root.replaceChildren(style, box(veilStyle, text));
    if (undo !== undefined) root.append(undoButton(el, undo, button, bare));
  };

  return {
    set(items, { labelled = true, bare = false } = {}) {
      const want = new Set(items.map((i) => i.el));
      for (const [el, { layer }] of layers)
        if (!want.has(el)) {
          layer.remove();
          layers.delete(el);
          undos.delete(el);
        }
      for (const item of items) {
        const { el, list, undo, look: veilStyle = DEFAULT_VEIL_STYLE } = item;
        const button: UndoLook = {
          placement: item.button?.placement ?? DEFAULT_SETTINGS.ui.ghostButton,
          style: item.button?.style ?? DEFAULT_BUTTON_STYLE,
          label: item.button?.label ?? DEFAULT_LABEL_STYLE,
        };
        const text = labelled && !bare ? (list ?? 'Ghostified') : undefined;
        const key = `${bare ? 'bare' : (text ?? '')}|${undo ? `undo:${undo.label}:${JSON.stringify([undo.glyph, button])}` : ''}|${JSON.stringify(veilStyle)}`;
        if (undo) undos.set(el, undo.onClick);
        else undos.delete(el);
        let held = layers.get(el);
        if (held) held.layer.sync();
        else {
          held = { layer: overlayItem(el, { attr: 'data-ghostify-veil' }), key: '' };
          layers.set(el, held);
        }
        // Blurred (an undo button on a box), the veil keeps hovers and clicks from the post; the
        // picker's veil lets them through to pick feeds, and Showing hidden leaves the post usable.
        held.layer.block(!!undo && !bare);
        held.layer.back(veilStyle.mode === 'deep' && !bare);
        held.layer.filterMedia(veilStyle.mode === 'media' && !bare ? veilFilter(veilStyle) : null);
        if (held.key === key) continue;
        held.key = key;
        draw(item, held.layer, veilStyle, button, text, bare);
      }
    },
    destroy() {
      for (const { layer } of layers.values()) layer.remove();
      layers.clear();
      undos.clear();
    },
  };
}
