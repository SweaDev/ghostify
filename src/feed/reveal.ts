import { HIGHLIGHT_CSS, highlighter } from '../sites/highlight';
import type { ItemState } from '../store/db';

/** The veil's label for each list a hidden item can be in. */
export const STATE_LABEL: Record<ItemState, string> = {
  ghost: 'Ghostified',
  bookmark: 'Bookmarked',
  later: 'Later',
  snoozed: 'Snoozed',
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

/** Blurred boxes labelled with the item's list over items, in their own shadow root (page nodes untouched). */
export function veil(doc: Document): Veil {
  const host = doc.createElement('div');
  host.setAttribute('data-ghostify-veil', '');
  const root = host.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = HIGHLIGHT_CSS;
  root.append(style);
  doc.documentElement.append(host);
  const marks = highlighter(doc, root);
  return {
    set: (items, labelled = true) =>
      marks.set(
        items.map(({ el, state }) => ({
          el,
          kind: 'ghost',
          label: labelled ? STATE_LABEL[state ?? 'ghost'] : undefined,
        })),
      ),
    destroy() {
      marks.destroy();
      host.remove();
    },
  };
}
