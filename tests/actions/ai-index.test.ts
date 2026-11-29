import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { makeCtx, run } from './ctx';

const index = ATOMIC_ACTIONS.get('ai-index');

describe('ai-index', () => {
  it('flags the item for the index and embeds it when AI is on', async () => {
    const ctx = await makeCtx({ ai: true });
    await run(index, ctx);
    expect(ctx.item.index).toBe(1);
    expect(ctx.services.embed).toHaveBeenCalledWith('dev.to:a');
  });

  it('only flags it while AI is off, for the backfill', async () => {
    const ctx = await makeCtx();
    await run(index, ctx);
    expect(ctx.item.index).toBe(1);
    expect(ctx.services.embed).not.toHaveBeenCalled();
  });
});
