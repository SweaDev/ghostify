import { createLlmProxy } from 'feedgrab';
import { browser } from 'wxt/browser';
import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { sendMessage } from '../messaging';
import { hostMatches, resolveProfile } from '../sites/model';
import { getSites, sitesItem } from '../sites/registry';
import { feedLooksOf, getSettings, lookFor, watchSettings } from '../store/settings';
import { getHiddenView, watchHiddenView } from '../store/show-hidden';
import { isContextInvalidated, messagingApi } from './api';
import { type FeedRuntime, startFeedRuntime } from './runtime';
import { watchUpgradeNotice } from './upgrade-notice';

/** feedgrab LLM calls go to the background, which holds the models and keys. */
const llm = createLlmProxy(async (req) => {
  const reply = await sendMessage('llm', { req });
  if (!reply.ok) throw new Error(reply.error.message);
  return reply.res;
});

/** Shared content-script body: (re)starts the runtime on load, SPA navigation and site edits. */
export async function runFeedContent(ctx: ContentScriptContext): Promise<void> {
  let runtime: FeedRuntime | undefined;
  let sig = '';
  let seq = 0;
  /** Restarts on navigation and view changes; storage changes only when they affect this page. */
  const restart = (force = true) =>
    start(force).catch((e) => {
      // The extension was reloaded or updated; this orphaned script can no longer reach it.
      if (isContextInvalidated(e)) runtime?.dispose();
      else console.warn('[ghostify]', e);
    });
  const start = async (force: boolean) => {
    const n = ++seq;
    const [sites, settings, hiddenView] = await Promise.all([
      getSites(),
      getSettings(),
      getHiddenView(),
    ]);
    const site = sites.find((s) => hostMatches(s.hostname, location.hostname));
    const look = lookFor(settings, site?.id);
    const feedLooks = site ? feedLooksOf(settings, site.id) : {};
    const { list: actions, longPressMs } = settings.actions;
    const next = JSON.stringify([
      site,
      settings.ai.enabled,
      look,
      feedLooks,
      actions,
      settings.tabs,
      longPressMs,
    ]);
    if (n !== seq || ctx.isInvalid || (!force && next === sig)) return;
    sig = next;
    // Posts hidden here come back when the page no longer has a feed Ghostify runs on.
    runtime?.dispose({ restore: !resolveProfile(sites, location.href, document) });
    runtime = startFeedRuntime({
      doc: document,
      url: location.href,
      sites,
      api: messagingApi,
      onViewChange: () => void restart(),
      llm: settings.ai.enabled ? llm : undefined,
      alive: () => browser.runtime?.id != null,
      look,
      feedLooks,
      actions,
      tabs: settings.tabs,
      longPressMs,
      hiddenView,
    });
  };
  ctx.addEventListener(window, 'wxt:locationchange', () => void restart());
  ctx.onInvalidated(sitesItem.watch(() => void restart(false)));
  ctx.onInvalidated(watchSettings(() => void restart(false)));
  // The hidden view changes the veil in place, without a restart.
  ctx.onInvalidated(watchHiddenView((view) => runtime?.setHiddenView(view)));
  ctx.onInvalidated(() => runtime?.dispose());
  await restart();
  const site = (await getSites()).find((s) => hostMatches(s.hostname, location.hostname));
  if (!site?.enabled || ctx.isInvalid) return;
  const stopNotice = watchUpgradeNotice(
    document,
    {
      claim: () => sendMessage('claimUpgradeNotice', undefined),
      open: () => sendMessage('openUpgrades', undefined),
    },
    (e) => {
      if (!isContextInvalidated(e)) console.warn('[ghostify]', e);
    },
  );
  ctx.onInvalidated(stopNotice);
}
