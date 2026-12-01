import { storage } from 'wxt/utils/storage';

/**
 * Show hidden: every page shows the items Ghostify hid under its veil instead of hiding them. One
 * switch for every tab and site, off by default, kept apart from settings so flipping it doesn't
 * restart the feed runtime.
 */
export const showHiddenItem = storage.defineItem<boolean>('local:showHidden', { fallback: false });

export const getShowHidden = () => showHiddenItem.getValue();
export const setShowHidden = (on: boolean) => showHiddenItem.setValue(on);
/** Calls `cb` with the new value on every change; returns an unwatch. */
export const watchShowHidden = (cb: (on: boolean) => void) => showHiddenItem.watch((v) => cb(!!v));
