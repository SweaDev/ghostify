import type { ItemState } from '../../store/db';
import { laterEnd } from '../../store/items';
import { defineAtomic } from '../define';

/** Puts the item in a Ghostify tab; Later adds it at the end. */
export default defineAtomic({
  id: 'add-to-tab',
  label: 'Add to a tab',
  description: 'Moves the item to Ghostified, Bookmarked, Viewed or the end of Later.',
  params: {
    tab: {
      type: 'select',
      label: 'Tab',
      default: 'ghost',
      options: [
        { value: 'ghost', label: 'Ghostified' },
        { value: 'bookmark', label: 'Bookmarked' },
        { value: 'later', label: 'Later' },
        { value: 'viewed', label: 'Viewed' },
      ],
    },
  },
  run: async (ctx, { tab }) => {
    const state = tab as ItemState;
    await ctx.patch({
      state,
      snoozeUntil: undefined,
      snoozeEnd: undefined,
      order: state === 'later' ? await laterEnd() : undefined,
    });
  },
});
