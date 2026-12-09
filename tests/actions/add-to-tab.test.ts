import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { db } from '@/src/store/db';
import { newTab } from '@/src/store/tabs';
import { makeCtx, run } from './ctx';

const add = ATOMIC_ACTIONS.get('add-to-tab');

describe('add-to-tab', () => {
  it('moves the item to Ghostified by default and to Bookmarks', async () => {
    const ctx = await makeCtx();
    await ctx.patch({ state: 'snoozed', snoozeUntil: 5, snoozeEnd: 'bookmark' });
    await run(add, ctx);
    expect(ctx.item.state).toBe('ghost');
    expect(ctx.item.snoozeUntil).toBeUndefined();
    expect(ctx.item.snoozeEnd).toBeUndefined();
    await run(add, ctx, { tab: 'bookmark' });
    expect((await db.items.get(ctx.item.key))?.state).toBe('bookmark');
  });

  it('adds to the end of Later, and only Later items keep an order', async () => {
    const ctx = await makeCtx();
    await db.items.put({ ...ctx.item, key: 'dev.to:z', id: 'z', state: 'later', order: 7 });
    await run(add, ctx, { tab: 'later' });
    expect(ctx.item).toMatchObject({ state: 'later', order: 8 });
    await run(add, ctx, { tab: 'ghost' });
    expect(ctx.item.order).toBeUndefined();
  });

  it('stamps when the item is queued, and clears it when it moves on', async () => {
    const ctx = await makeCtx();
    await run(add, ctx, { tab: 'queued' });
    expect(ctx.item).toMatchObject({ state: 'queued', queuedAt: ctx.now });
    await run(add, ctx, { tab: 'bookmark' });
    expect(ctx.item.queuedAt).toBeUndefined();
  });

  it('moves the item to Viewed', async () => {
    const ctx = await makeCtx();
    await ctx.patch({ state: 'later', order: 3 });
    await run(add, ctx, { tab: 'viewed' });
    expect(ctx.item.state).toBe('viewed');
    expect(ctx.item.order).toBeUndefined();
  });

  it('puts the item in a tab of the user’s own', async () => {
    const ctx = await makeCtx();
    const { tabs, id } = newTab(ctx.settings.tabs, 'Recipes');
    ctx.settings = { ...ctx.settings, tabs };
    await ctx.patch({ state: 'later', order: 3 });
    await run(add, ctx, { tab: id });
    expect(ctx.item).toMatchObject({ state: id });
    expect(ctx.item.order).toBeUndefined();
  });

  it('falls back to Ghostified for an unknown or deleted tab, and for Snoozed', async () => {
    const ctx = await makeCtx();
    for (const tab of ['nope', 'tab-gone', 'snoozed']) {
      await ctx.patch({ state: 'bookmark' });
      await run(add, ctx, { tab });
      expect(ctx.item.state).toBe('ghost');
    }
  });
});
