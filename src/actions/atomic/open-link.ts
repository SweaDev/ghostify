import { browser } from 'wxt/browser';
import { safeUrl } from '../../background/guard';
import { defineAtomic } from '../define';

/** Opens the item's link in the tab the action came from (from the popup: the active tab). */
export default defineAtomic({
  id: 'open-link',
  label: 'Open link',
  description: 'Opens the item’s original page in the tab you ran the action from.',
  opens: true,
  run: async (ctx) => {
    const url = safeUrl(ctx.item.url);
    if (!url) return;
    const tabId =
      ctx.tabId ?? (await browser.tabs.query({ active: true, lastFocusedWindow: true }))[0]?.id;
    if (tabId === undefined) await browser.tabs.create({ url });
    else await browser.tabs.update(tabId, { url });
  },
});
