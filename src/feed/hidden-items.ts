import { type FeedItem, type RemovalHandle, removeItem } from 'feedgrab';
import type { ItemState } from '../store/db';
import type { HiddenView } from '../store/show-hidden';
import { type TabSettings, tabGlyph, tabLabel } from '../store/tabs';
import type { VeilStyle } from '../store/veil-style';
import type { ButtonLook } from './ghost-button';
import { type Veil, veil } from './reveal';

export interface HiddenItemsOptions {
  doc: Document;
  /** The lists' names and glyphs, for the veil's labels. */
  tabs: TabSettings;
  lookOf(item: FeedItem): { veil?: VeilStyle; button?: ButtonLook };
  /** The undo button of a veiled item was pressed. */
  onUndo(item: FeedItem): void;
}

export interface HiddenItems {
  hide(item: FeedItem): void;
  /** Shows a hidden item again, as a plain post. */
  restore(id: string): void;
  /** Whether the item is hidden, on the page or under the veil. */
  has(id: string): boolean;
  /** A hidden item came back as a new node: hides that one. False when it isn't off the page. */
  remount(item: FeedItem): boolean;
  /** The list the item is in, for the veil's label (unset: Ghostified). */
  setState(id: string, state: ItemState): void;
  /** Returns whether the view changed. */
  setView(view: HiddenView): boolean;
  /** While the picker runs, hidden items are on the page under a labelled veil. */
  setPicking(on: boolean): void;
  /** Stops; with `restore`, the items it took off the page show again. */
  destroy(restore?: boolean): void;
}

/**
 * The hidden items of a page: off the page, or, while the picker runs or the hidden view is Blurred
 * or Showing hidden, on it under a veil.
 */
export function createHiddenItems(o: HiddenItemsOptions): HiddenItems {
  const removed = new Map<string, { item: FeedItem; handle: RemovalHandle }>();
  const veiled = new Map<string, FeedItem>();
  const states = new Map<string, ItemState>();
  let picking = false;
  let view: HiddenView = 'hidden';
  let layer: Veil | undefined;

  // Blurred or shown, each veiled item gets an undo button in its veil, at the ghost button's
  // spot, that names its list; only the picker's veil labels the item itself. Shown, the veil is
  // bare: no box, just that button's glyph.
  const draw = () => {
    const undo = view !== 'hidden' && !picking;
    layer?.set(
      [...veiled.values()].map((i) => {
        const state = states.get(i.id) ?? 'ghost';
        const list = tabLabel(o.tabs, state);
        const look = o.lookOf(i);
        return {
          el: i.element,
          list,
          look: look.veil,
          button: look.button,
          undo: undo
            ? { label: list, glyph: tabGlyph(o.tabs, state), onClick: () => o.onUndo(i) }
            : undefined,
        };
      }),
      { labelled: !undo, bare: undo && view === 'shown' },
    );
  };

  const hide = (item: FeedItem) => {
    if (layer) {
      veiled.set(item.id, item);
      draw();
    } else if (!removed.has(item.id)) removed.set(item.id, { item, handle: removeItem(item) });
  };

  /** Hidden items come back under the veil, or go off the page again, as the mode says now. */
  const update = () => {
    const on = picking || view !== 'hidden';
    if (on && !layer) {
      layer = veil(o.doc);
      for (const [id, { item, handle }] of removed) {
        handle.restore();
        veiled.set(id, item);
      }
      removed.clear();
    } else if (!on && layer) {
      layer.destroy();
      layer = undefined;
      const items = [...veiled.values()];
      veiled.clear();
      for (const item of items) hide(item);
    }
    draw();
  };

  const restore = (id: string) => {
    removed.get(id)?.handle.restore();
    removed.delete(id);
    if (veiled.delete(id)) draw();
  };

  return {
    hide,
    restore,
    has: (id) => removed.has(id) || veiled.has(id),
    remount(item) {
      if (!removed.delete(item.id)) return false;
      hide(item);
      return true;
    },
    setState: (id, state) => void states.set(id, state),
    setView(next) {
      if (next === view) return false;
      view = next;
      update();
      return true;
    },
    setPicking(on) {
      if (on === picking) return;
      picking = on;
      update();
    },
    destroy(back) {
      if (back) for (const id of [...removed.keys()]) restore(id);
      layer?.destroy();
    },
  };
}
