import { browser } from 'wxt/browser';
import { safeUrl } from '../../background/guard';
import { defineAtomic } from '../define';

/** Opens the item's link in a new window. */
export default defineAtomic({
  id: 'open-window',
  label: 'Open in a new window',
  description: 'Opens the item’s original page in a new window.',
  opens: true,
  run: async (ctx) => {
    const url = safeUrl(ctx.item.url);
    if (url) await browser.windows.create({ url, focused: true });
  },
});
