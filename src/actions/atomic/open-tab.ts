import { browser } from 'wxt/browser';
import { safeUrl } from '../../background/guard';
import { defineAtomic } from '../define';

/** Opens the item's link in a new tab, next to the tab the action came from. */
export default defineAtomic({
  id: 'open-tab',
  label: 'Open link in a new tab',
  description: 'Opens the item’s original page in a new tab.',
  opens: true,
  params: {
    active: {
      type: 'select',
      label: 'Tab',
      default: 'yes',
      options: [
        { value: 'yes', label: 'Switch to it' },
        { value: 'no', label: 'In the background' },
      ],
    },
  },
  run: async (ctx, { active }) => {
    const url = safeUrl(ctx.item.url);
    if (!url) return;
    const tab = { url, active: active === 'yes' };
    if (ctx.tabId === undefined) return void (await browser.tabs.create(tab));
    // The opener may be gone (its tab closed while the step ran).
    await browser.tabs
      .create({ ...tab, openerTabId: ctx.tabId })
      .catch(() => browser.tabs.create(tab));
  },
});
