import type { ActionCtx, AtomicAction, Params } from '@/src/actions/define';
import { paramsFor } from '@/src/actions/registry';
import { db } from '@/src/store/db';
import { ghostify, patchItem } from '@/src/store/items';
import { DEFAULT_SETTINGS, type Settings } from '@/src/store/settings';

/** A stored item and a context over it, with spied services. */
export async function makeCtx(
  opts: { ai?: boolean; now?: number; id?: string; url?: string; tabId?: number } = {},
): Promise<
  ActionCtx & {
    services: {
      enrich: ReturnType<typeof vi.fn>;
      embed: ReturnType<typeof vi.fn>;
      copy: ReturnType<typeof vi.fn>;
    };
  }
> {
  await db.items.clear();
  const item = await ghostify({
    id: opts.id ?? 'a',
    host: 'dev.to',
    siteId: 'devto',
    view: 'loggedOut',
    title: 'Post',
    excerpt: '',
    ...(opts.url && { url: opts.url }),
  });
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    ai: { ...DEFAULT_SETTINGS.ai, enabled: !!opts.ai },
  };
  const ctx = {
    item,
    settings,
    now: opts.now ?? 1000,
    tabId: opts.tabId,
    services: {
      enrich: vi.fn(async () => {}),
      embed: vi.fn(async () => {}),
      copy: vi.fn(async (_text: string) => {}),
    },
    patch: async (p: Parameters<ActionCtx['patch']>[0]) => {
      ctx.item = await patchItem(ctx.item.key, p);
      return ctx.item;
    },
  };
  return ctx;
}

export const run = (a: AtomicAction | undefined, ctx: ActionCtx, params?: Params) => {
  if (!a) throw new Error('missing atomic action');
  return a.run(ctx, paramsFor(a, params));
};
