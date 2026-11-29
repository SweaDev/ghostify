import { defineAtomic } from '../define';

/** Writes the item's summary and tags with the general model (when AI is on). */
export default defineAtomic({
  id: 'ai-summarize',
  label: 'AI: summary and tags',
  description: 'The general model writes a one-sentence summary and topic tags.',
  run: async (ctx) => {
    if (!ctx.settings.ai.enabled) return;
    await ctx.services.enrich(ctx.item.key);
  },
});
