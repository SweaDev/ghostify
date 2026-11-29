import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { makeCtx, run } from './ctx';

const hide = ATOMIC_ACTIONS.get('hide');

describe('hide', () => {
  it('marks itself as hiding and clears a pin', async () => {
    const ctx = await makeCtx();
    await ctx.patch({ pin: 'bookmark-only' });
    await run(hide, ctx);
    expect(hide?.hides).toBe(true);
    expect(ctx.item.pin).toBeUndefined();
  });
});
