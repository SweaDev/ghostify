import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { makeCtx, run } from './ctx';

const summarize = ATOMIC_ACTIONS.get('ai-summarize');

describe('ai-summarize', () => {
  it('enriches the item when AI is on', async () => {
    const ctx = await makeCtx({ ai: true });
    await run(summarize, ctx);
    expect(ctx.services.enrich).toHaveBeenCalledWith('dev.to:a');
  });

  it('does nothing while AI is off', async () => {
    const ctx = await makeCtx();
    await run(summarize, ctx);
    expect(ctx.services.enrich).not.toHaveBeenCalled();
  });
});
