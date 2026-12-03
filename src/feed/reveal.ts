import { type ItemOverlay, overlayItem } from 'feedgrab/overlay';
import { HIGHLIGHT_CSS } from '../sites/highlight';
import type { ItemState } from '../store/db';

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

export interface Veil {
  /**
   * Veils these items, each labelled with its list (unset: Ghostified), or unlabelled when
   * `labelled` is false (another button already names the list).
   */
  set(items: { el: Element; state?: ItemState }[], labelled?: boolean): void;
  destroy(): void;
}

/**
 * Blurred boxes labelled with the item's list, each in a layer feedgrab puts inside its item
 * (`overlayItem`): it scrolls with the item and stays under the site's headers and menus.
 */
export function veil(doc: Document): Veil {
  const layers = new Map<Element, ItemOverlay>();
  const draw = ({ root }: ItemOverlay, label?: string) => {
    const box = doc.createElement('div');
    box.className = 'hl ghost';
    if (label) {
      const tag = doc.createElement('span');
      tag.className = 'hl-label';
      tag.textContent = label;
      box.append(tag);
    }
    const style = doc.createElement('style');
    style.textContent = HIGHLIGHT_CSS;
    root.replaceChildren(style, box);
  };
  return {
    set(items, labelled = true) {
      const want = new Set(items.map((i) => i.el));
      for (const [el, layer] of layers)
        if (!want.has(el)) {
          layer.remove();
          layers.delete(el);
        }
      for (const { el, state } of items) {
        let layer = layers.get(el);
        if (layer) layer.sync();
        else {
          layer = overlayItem(el, { attr: 'data-ghostify-veil' });
          layers.set(el, layer);
        }
        draw(layer, labelled ? STATE_LABEL[state ?? 'ghost'] : undefined);
      }
    },
    destroy() {
      for (const layer of layers.values()) layer.remove();
      layers.clear();
    },
  };
}
