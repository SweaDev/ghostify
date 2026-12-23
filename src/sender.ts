import { type Browser, browser } from 'wxt/browser';

/**
 * Whether a message or port comes from the extension's background: not from a page's content script
 * or a frame in a tab (`tab` is set), nor from another extension.
 */
export const fromBackground = (sender: Browser.runtime.MessageSender | undefined): boolean =>
  !!sender && sender.id === browser.runtime.id && !sender.tab;
