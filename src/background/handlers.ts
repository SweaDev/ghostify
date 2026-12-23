import { FeedgrabError } from 'feedgrab';
import { browser } from 'wxt/browser';
import { forgetUndos, runAction, undoAction, unghostItem } from '../actions/run';
import { specFor } from '../ai/browser/catalog';
import { isReady } from '../ai/browser/provider';
import { checkPurpose } from '../ai/check';
import { handleDecision } from '../ai/decision';
import { modelTag } from '../ai/embed';
import type { ProtocolMap } from '../messaging';
import { onMessage } from '../messaging';
import { hostMatches, type Site } from '../sites/model';
import { getSites } from '../sites/registry';
import { GHOSTIFY, offeredOn } from '../store/actions';
import type { GhostDraft } from '../store/db';
import { convertSeen, isKept, storedKey, withStoredId } from '../store/id-format';
import { feedState, getItem, listItems, setState } from '../store/items';
import { itemKey } from '../store/keys';
import { samplesNeeded, saveSample } from '../store/samples';
import { getSettings } from '../store/settings';
import { makeThumb } from '../thumbs';
import { runUpgrade } from '../upgrades';
import { claimNotice } from '../upgrades/notice';
import { errorText } from '../util';
import {
  pauseAll,
  pauseJob,
  resumeAll,
  resumeJob,
  runJob,
  stopAll,
  stopJob,
  withoutJobs,
} from './ai-queue';
import { deleteModel, downloadModel } from './browser-models';
import { guard } from './guard';
import { backfill, reindex } from './indexer';
import { actionServices, ask, digest, embedKey, enrich, forget, searchSemantic } from './jobs';
import { savePage } from './page';

const JOB = { pause: pauseJob, resume: resumeJob, stop: stopJob };
const ALL = { pause: pauseAll, resume: resumeAll, stop: stopAll };

/** Runs an action on a feed item; a newly stored item gets its thumbnail. */
async function act({
  draft,
  actionId,
  tabId,
}: {
  draft: GhostDraft;
  actionId: string;
  tabId?: number;
}) {
  const r = await runAction({
    draft,
    actionId,
    tabId,
    settings: await getSettings(),
    services: actionServices,
  });
  if (r.created) void makeThumb(r.key);
  return r;
}

function describe(req: unknown): { kind: 'decision' | 'detect'; label: string; input: string } {
  const r = req as { task?: string; criteria?: string[]; items?: { text: string }[] };
  if (r.task === 'classify')
    return {
      kind: 'decision',
      label: `${r.items?.length ?? 0} items · ${r.criteria?.join(' / ')}`,
      input: (r.items ?? []).map((i) => i.text.slice(0, 200)).join('\n---\n'),
    };
  return { kind: 'detect', label: 'Find feeds on a page', input: '' };
}

/** The site `siteId` if `url` is on it, and the ids of its feeds. */
async function siteFeeds(siteId: string, url: string): Promise<{ site?: Site; ids: Set<string> }> {
  const site = (await getSites()).find((s) => s.id === siteId);
  if (!site || !hostMatches(site.hostname, new URL(url).hostname)) return { ids: new Set() };
  return { site, ids: new Set(site.profiles.flatMap((e) => e.profile.feeds.map((f) => f.id))) };
}

type Handlers = {
  [K in keyof ProtocolMap]: (
    data: Parameters<ProtocolMap[K]>[0],
  ) => ReturnType<ProtocolMap[K]> | Promise<ReturnType<ProtocolMap[K]>>;
};

export const handlers: Handlers = {
  isGhosted: async ({ host, ids }) => {
    await convertSeen(host, ids);
    return feedState(host, ids);
  },
  ghostify: async (draft) => {
    const r = await act({ draft: await withStoredId(draft), actionId: GHOSTIFY });
    return r.item ?? (await getItem(r.key)) ?? Promise.reject(new Error('Not stored'));
  },
  act: async ({ draft: sent, actionId, fromPage, tabId }) => {
    const draft = await withStoredId(sent);
    if (fromPage && actionId !== GHOSTIFY) {
      const s = await getSettings();
      const pinned = (await getItem(itemKey(draft.host, draft.id)))?.pin === actionId;
      if (!pinned && !offeredOn(s.actions, draft.siteId, actionId))
        throw new Error(`Ghostify: ${actionId} is not offered on this site`);
    }
    return act({ draft, actionId, tabId });
  },
  runAction: async ({ key, actionId, tabId }) =>
    runAction({ key, actionId, tabId, settings: await getSettings(), services: actionServices }),
  undoAction: ({ key }) => undoAction(key),
  // From a page: undoable for a minute (its toast offers Undo).
  unghost: async ({ key }) => {
    const stored = await storedKey(key);
    await unghostItem(stored);
    return stored;
  },
  autoGhostify: async (sent) => {
    if (await isKept(itemKey(sent.host, sent.id))) return null;
    const draft = await withStoredId(sent);
    const known = await getItem(itemKey(draft.host, draft.id));
    if (known) return known;
    return (await act({ draft, actionId: GHOSTIFY })).item;
  },
  setState: ({ key, state, snoozeUntil }) => setState(key, state, snoozeUntil),
  listItems: (q) => listItems(q),
  savePage: async (req) => {
    const r = await savePage(req, await getSettings(), actionServices);
    if (r.created) void makeThumb(r.key);
    return { key: r.key, item: r.item };
  },
  openDashboard: async () => {
    await browser.tabs.create({ url: browser.runtime.getURL('/dashboard.html') });
  },
  claimUpgradeNotice: () => claimNotice(),
  openUpgrades: async () => {
    await browser.tabs.create({ url: browser.runtime.getURL('/options.html#general/upgrades') });
  },
  runUpgrade: ({ version }) =>
    withoutJobs(async () => {
      const done = await runUpgrade(version);
      forgetUndos();
      return done;
    }),
  checkAi: ({ purpose }) =>
    runJob(
      { kind: 'check', label: `Test ${purpose} model`, high: true, pausable: false },
      ({ signal }) => checkPurpose(purpose, signal),
    ).catch((e: Error) => ({ ok: false, message: e.message })),
  enrich: async ({ key }) => {
    // Asked for explicitly: the embedding still runs, then the caller hears why the summary failed.
    const failed = await enrich(key, true).then(
      () => undefined,
      (e: unknown) => e,
    );
    await embedKey(key).catch(() => {});
    if (failed) throw failed;
  },
  aiJob: ({ id, action }) => JOB[action](id),
  aiAll: ({ action }) => ALL[action](),
  digest: ({ key }) => digest(key),
  ask: ({ key, question }) => ask(key, question),
  forget: ({ key, qaId }) => forget(key, qaId),
  searchSemantic: ({ query, filters }) => searchSemantic(query, filters),
  reindex: () => reindex(),
  browserModel: async ({ action, purpose, model }) => {
    if (action === 'delete') return deleteModel(model);
    const spec = specFor(model, purpose, (await getSettings()).ai.device);
    // Runs on after the settings page closes; progress and errors go to session storage.
    void downloadModel(spec)
      .then(() => (purpose === 'embedding' ? backfill() : undefined))
      .catch((e) => console.warn('[ghostify:ai] download', e));
  },
  llm: async ({ req }) => {
    try {
      const d = describe(req);
      const s = await getSettings();
      // In-browser models not downloaded: answer at once instead of logging a failed job per page.
      const ready =
        (d.kind === 'decision' && (await isReady(s, 'decision'))) || (await isReady(s, 'general'));
      if (s.ai.enabled && !ready)
        return {
          ok: false,
          error: { code: 'LLM_UNAVAILABLE', message: 'Download the AI models in Settings → AI' },
        };
      const res = await runJob(
        {
          ...d,
          model: modelTag(s.ai[d.kind === 'decision' ? 'decision' : 'general']),
          high: true,
          pausable: false,
          failIfPaused: true,
        },
        async ({ signal, update }) => {
          const r = await handleDecision(req, { signal });
          update({ output: JSON.stringify(r).slice(0, 2000) });
          return r;
        },
      );
      return { ok: true, res };
    } catch (e) {
      return {
        ok: false,
        error: {
          code: e instanceof FeedgrabError ? e.code : 'LLM_UNAVAILABLE',
          message: errorText(e),
        },
      };
    }
  },
  samplesNeeded: async ({ siteId, feedIds, url }) => {
    const { ids } = await siteFeeds(siteId, url);
    return samplesNeeded(
      siteId,
      feedIds.filter((f) => ids.has(f)),
    );
  },
  saveSample: async ({ siteId, feedId, url, html }) => {
    const { ids } = await siteFeeds(siteId, url);
    if (!ids.has(feedId)) throw new Error('unknown feed');
    await saveSample({ siteId, feedId, url, html });
  },
  addSite: async ({ tabId }) => {
    const token = crypto.randomUUID();
    await browser.storage.session.set({ [`grab:${tabId}`]: token });
    // The page agent reads its launch (token, tab) from the extension's isolated world.
    await browser.scripting.executeScript({
      target: { tabId },
      func: (launch: { token: string; tabId: number }) => {
        (globalThis as Record<string, unknown>).__ghostifyGrab = launch;
      },
      args: [{ token, tabId }],
    });
    await browser.scripting.executeScript({
      target: { tabId },
      files: ['/content-scripts/picker.js'],
    });
  },
  openGrabWindow: async ({ token, tabId }) => {
    if (tabId === undefined) throw new Error('The Grab window needs the page’s tab');
    const stored = (await browser.storage.session.get(`grab:${tabId}`))[`grab:${tabId}`];
    if (stored !== token) throw new Error('This Grab session ended; start it again from the popup');
    const q = new URLSearchParams({ tab: String(tabId), token, mode: 'window' });
    await browser.windows.create({
      // Its own page: grab.html is web-accessible with a per-session URL, which Chrome only
      // serves inside the page's iframe.
      url: `${browser.runtime.getURL('/grab-window.html')}?${q}`,
      type: 'popup',
      width: 440,
      height: 860,
      focused: true,
    });
  },
};

export function registerHandlers(): void {
  for (const type of Object.keys(handlers) as (keyof ProtocolMap)[]) {
    // biome-ignore lint/suspicious/noExplicitAny: handler/data types are tied by the map above
    const handler = handlers[type] as (data: any) => unknown;
    onMessage(type, ({ data, sender }) => handler(guard(type, data, sender)) as never);
  }
}
