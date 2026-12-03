import { browser } from 'wxt/browser';

/**
 * Chrome: opens the offscreen document (`offscreen.html`) unless it is open. The one document an
 * extension may have hosts the in-browser model worker and writes the clipboard.
 */
export async function ensureOffscreen(): Promise<void> {
  const contexts = await browser.runtime.getContexts?.({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (contexts?.length) return;
  await browser.offscreen
    .createDocument({
      url: 'offscreen.html',
      reasons: ['WORKERS', 'CLIPBOARD'],
      justification:
        'Runs the AI models you downloaded in a web worker, on this device, and copies links you ask to copy.',
    })
    .catch((e: Error) => {
      if (!/single offscreen/i.test(e.message)) throw e;
    });
}
