import { defineAtomic } from '../define';

const DAY = 86_400_000;

/** Snoozes the item; when the time is up it is unghostified and shows on the site again. */
export default defineAtomic({
  id: 'snooze',
  label: 'Snooze',
  description: 'Moves the item to Snoozed; it is unghostified when the time is up.',
  // A time picked in the popup (`ctx.snoozeUntil`) replaces the days.
  params: { days: { type: 'number', label: 'Days', default: 3, min: 0.01, max: 365 } },
  run: async (ctx, { days }) => {
    await ctx.patch({
      state: 'snoozed',
      snoozeUntil: ctx.snoozeUntil ?? ctx.now + Math.round(Number(days) * DAY),
      snoozeEnd: undefined,
      order: undefined,
      queuedAt: undefined,
    });
  },
});
