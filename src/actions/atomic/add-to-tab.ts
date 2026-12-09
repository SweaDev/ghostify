import { laterEnd, queuedAt } from '../../store/items';
import { targetTabs } from '../../store/tabs';
import { defineAtomic } from '../define';

/** Puts the item in a tab, built in or the user's own; Later adds it at the end, Queued stamps when. */
export default defineAtomic({
  id: 'add-to-tab',
  label: 'Add to a tab',
  description: 'Moves the item to a tab (yours too); Later adds it at the end.',
  params: { tab: { type: 'tab', label: 'Tab', default: 'ghost' } },
  run: async (ctx, { tab }) => {
    // A tab that is gone (or Snoozed, which needs a time) falls back to Ghostified.
    const state = targetTabs(ctx.settings.tabs).find((t) => t.id === tab)?.id ?? 'ghost';
    await ctx.patch({
      state,
      snoozeUntil: undefined,
      snoozeEnd: undefined,
      order: state === 'later' ? await laterEnd() : undefined,
      queuedAt: queuedAt(state, ctx.now),
    });
  },
});
