import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { makeCtx, run } from './ctx';

const copy = ATOMIC_ACTIONS.get('copy-link');
const URL = 'https://dev.to/a_(b)';

describe('copy-link', () => {
  it('copies the URL by default', async () => {
    const ctx = await makeCtx({ url: URL });
    await run(copy, ctx);
    expect(ctx.services.copy).toHaveBeenCalledWith(URL);
  });

  it('copies a Markdown link or the title and URL', async () => {
    const ctx = await makeCtx({ url: URL });
    await ctx.patch({ title: 'A [b] post' });
    await run(copy, ctx, { format: 'markdown' });
    expect(ctx.services.copy).toHaveBeenLastCalledWith(
      '[A \\[b\\] post](https://dev.to/a_%28b%29)',
    );
    await run(copy, ctx, { format: 'title' });
    expect(ctx.services.copy).toHaveBeenLastCalledWith(`A [b] post\n${URL}`);
  });

  it('copies the URL alone for an untitled item, and nothing without a link', async () => {
    const ctx = await makeCtx({ url: URL });
    await ctx.patch({ title: ' ' });
    await run(copy, ctx, { format: 'markdown' });
    expect(ctx.services.copy).toHaveBeenLastCalledWith(URL);
    const bare = await makeCtx();
    await run(copy, bare);
    expect(bare.services.copy).not.toHaveBeenCalled();
  });
});
