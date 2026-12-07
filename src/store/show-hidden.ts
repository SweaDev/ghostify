import { storage } from 'wxt/utils/storage';

/**
 * How pages show the items Ghostify hid: `hidden` (off the page), `blurred` (under its veil, with
 * a labelled undo button) or `shown` (in full, with only the undo icon). One choice for every tab
 * and site, kept apart from settings so changing it doesn't restart the feed runtime.
 */
export type HiddenView = 'hidden' | 'blurred' | 'shown';
export const HIDDEN_VIEWS: readonly HiddenView[] = ['hidden', 'blurred', 'shown'];

/** Reads a stored view; older versions kept a boolean, where `true` was the blurred veil. */
export const toHiddenView = (v: unknown): HiddenView =>
  v === true ? 'blurred' : HIDDEN_VIEWS.includes(v as HiddenView) ? (v as HiddenView) : 'hidden';

export const hiddenViewItem = storage.defineItem<HiddenView | boolean>('local:showHidden', {
  fallback: 'hidden',
});

export const getHiddenView = async () => toHiddenView(await hiddenViewItem.getValue());
export const setHiddenView = (view: HiddenView) => hiddenViewItem.setValue(view);
/** Calls `cb` with the new view on every change; returns an unwatch. */
export const watchHiddenView = (cb: (view: HiddenView) => void) =>
  hiddenViewItem.watch((v) => cb(toHiddenView(v)));
