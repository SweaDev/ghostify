import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { makeCtx, run } from './ctx';

const snooze = ATOMIC_ACTIONS.get('snooze');
const DAY = 86_400_000;

describe('snooze', () => {
  it('snoozes for 3 days by default', async () => {
    const ctx = await makeCtx({ now: 1000 });
    await run(snooze, ctx);
    expect(ctx.item).toMatchObject({ state: 'snoozed', snoozeUntil: 1000 + 3 * DAY });
    expect(ctx.item.snoozeEnd).toBeUndefined();
  });

  it('takes a queued item out of Queued', async () => {
    const ctx = await makeCtx({ now: 1000 });
    await ctx.patch({ state: 'queued', queuedAt: 900 });
    await run(snooze, ctx);
    expect(ctx.item.state).toBe('snoozed');
    expect(ctx.item.queuedAt).toBeUndefined();
  });

  it('takes its days option, clamped', async () => {
    const ctx = await makeCtx({ now: 0 });
    await run(snooze, ctx, { days: 0.5 });
    expect(ctx.item.snoozeUntil).toBe(DAY / 2);
    await run(snooze, ctx, { days: 1000 });
    expect(ctx.item.snoozeUntil).toBe(365 * DAY);
  });

  it('takes a picked time over its days', async () => {
    const ctx = await makeCtx({ now: 0 });
    await run(snooze, { ...ctx, snoozeUntil: 5000 }, { days: 2 });
    expect(ctx.item.snoozeUntil).toBe(5000);
  });
});
