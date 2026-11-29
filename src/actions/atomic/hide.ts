import { defineAtomic } from '../define';

/** Hides the item on the site (feedgrab `removeItem` in the page). */
export default defineAtomic({
  id: 'hide',
  label: 'Hide from the feed',
  description: 'The item disappears from the site until it is unghostified.',
  hides: true,
  run: async (ctx) => {
    await ctx.patch({ pin: undefined });
  },
});
