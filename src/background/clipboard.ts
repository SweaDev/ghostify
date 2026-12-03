import { browser } from 'wxt/browser';
import { ensureOffscreen } from './offscreen';

/** The message the background sends the offscreen document to copy text. */
export const COPY_MESSAGE = 'ghostify:copy';

/** Copies text with a hidden textarea (pages that can't use `navigator.clipboard`). */
export function execCopy(doc: Document, text: string): boolean {
  const area = doc.createElement('textarea');
  area.value = text;
  doc.body.append(area);
  area.select();
  try {
    return doc.execCommand('copy');
  } finally {
    area.remove();
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Writes text to the clipboard from the background: through the offscreen document on Chrome (its
 * service worker has no clipboard), else with `navigator.clipboard` (Firefox's background page).
 */
export async function copyText(text: string): Promise<void> {
  if (!browser.offscreen) return navigator.clipboard.writeText(text);
  await ensureOffscreen();
  // A just-opened document may not listen yet.
  for (let i = 0; ; i++) {
    try {
      const ok = await browser.runtime.sendMessage({ type: COPY_MESSAGE, text });
      if (ok === true) return;
      throw new Error('Copy failed');
    } catch (e) {
      if (i >= 4 || !/receiving end/i.test((e as Error).message)) throw e;
      await sleep(100);
    }
  }
}
