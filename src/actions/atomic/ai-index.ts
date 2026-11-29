import { defineAtomic } from '../define';

/** Adds the item to semantic search (embedded now when AI is on, else by the backfill later). */
export default defineAtomic({
  id: 'ai-index',
  label: 'AI: add to semantic search',
  description: 'The embedding model indexes the item so semantic search can find it.',
  run: async (ctx) => {
    await ctx.patch({ index: 1 });
    if (!ctx.settings.ai.enabled) return;
    await ctx.services.embed(ctx.item.key);
  },
});
