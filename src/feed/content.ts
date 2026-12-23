import { createLlmProxy } from 'feedgrab';
import { browser } from 'wxt/browser';
import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { sendMessage } from '../messaging';
import { hostMatches, resolveProfile } from '../sites/model';
import { getSites, sitesItem } from '../sites/registry';
import { trayFor } from '../store/actions';
import {
  feedVeilsOf,
  getSettings,
  labelFor,
  placementFor,
  styleFor,
  veilFor,
  watchSettings,
} from '../store/settings';
import { getHiddenView, watchHiddenView } from '../store/show-hidden';
import { isContextInvalidated, messagingApi } from './api';
import { type FeedRuntime, startFeedRuntime } from './runtime';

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
    const placement = placementFor(settings, site?.id);
    const style = styleFor(settings, site?.id);
    const tray = trayFor(settings.actions, site?.id);
    const label = labelFor(settings, site?.id);
    const veilStyle = veilFor(settings, site?.id);
    const feedVeilStyles = site ? feedVeilsOf(settings, site.id) : {};
    const { list: actions, longPressMs } = settings.actions;
    const next = JSON.stringify([
      site,
      settings.ai.enabled,
      placement,
      style,
      actions,
      tray.map((a) => a.id),
      label,
      veilStyle,
      feedVeilStyles,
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
      placement,
      style,
      actions,
      tray,
      label,
      veilStyle,
      feedVeilStyles,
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
}
