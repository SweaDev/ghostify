import { parseLlmRequest } from 'feedgrab/llm';
import { browser } from 'wxt/browser';
import type { ProtocolMap } from '../messaging';
import type { GhostDraft } from '../store/db';
import { SAMPLE_MAX_CHARS } from '../store/samples';
import { cleanDraft, MAX, safeUrl } from './clean';

export interface Sender {
  url?: string;
  tab?: unknown;
}

/** A content script: it runs in a tab and its URL is the page's, not an extension page. */
export function isContentScript(sender: Sender, extBase = browser.runtime.getURL('/')): boolean {
  return !!sender.tab && !sender.url?.startsWith(extBase);
}

const deny = (why: string): never => {
  throw new Error(`Ghostify: ${why}`);
};

type Message = keyof ProtocolMap;
type Data<K extends Message> = Parameters<ProtocolMap[K]>[0];

/** Who sent a message. */
interface From {
  /** The host of the web page it comes from; unset for Ghostify's own pages. */
  host?: string;
  /** The sender's tab. */
  tabId?: number;
}

/** Checks a message and returns the data its handler gets. Data from a page can be anything. */
type Rule<K extends Message> = (data: Data<K>, from: From) => Data<K>;

/** Only Ghostify's own pages may send it. */
const ownPages =
  <K extends Message>(rule: Rule<K> = (d) => d): Rule<K> =>
  (data, from) =>
    from.host === undefined ? rule(data, from) : deny('not allowed from web pages');

/** A page may only send things about itself. */
const sameHost = (host: unknown, from: From) => {
  if (from.host !== undefined && host !== from.host) deny('host mismatch');
};
const ownItem = <T extends { key: string }>(data: T, from: From): T => {
  if (from.host !== undefined && !data.key?.startsWith(`${from.host}:`)) deny('host mismatch');
  return data;
};
const text = (v: unknown, max: number, what: string): string =>
  typeof v === 'string' && v.length <= max ? v : deny(`bad ${what}`);
const draftOf = (data: GhostDraft, from: From): GhostDraft => {
  const draft = cleanDraft(data);
  sameHost(draft.host, from);
  return draft;
};
/** Steps that open links use the sender's tab; a sender can't name another one. */
const tabOf = ({ tabId }: From) => (tabId === undefined ? {} : { tabId });

/** A page asks about the site and page it is. */
const samplePage = (d: { siteId: string; url: string }, from: From) => {
  const url = safeUrl(d.url) ?? deny('host mismatch');
  sameHost(new URL(url).hostname, from);
  return { siteId: text(d.siteId, MAX.id, 'site'), url };
};

/** Every message has its rule: without one it doesn't compile, and at runtime it is refused. */
const RULES: { [K in Message]: Rule<K> } = {
  isGhosted(d, from) {
    sameHost(d.host, from);
    if (from.host === undefined) return d;
    return { host: d.host, ids: (Array.isArray(d.ids) ? d.ids : []).slice(0, MAX.ids) };
  },
  ghostify: draftOf,
  autoGhostify: draftOf,
  // The handler then checks that a page may run the action (Ghostify, its tray, or a pin).
  act(d, from) {
    const actionId = text(d.actionId, MAX.short, 'action');
    // Auto-rule labels only come with autoGhostify.
    const { auto: _, ...draft } = draftOf(d.draft, from);
    return { draft, actionId, ...tabOf(from), ...(from.host !== undefined && { fromPage: true }) };
  },
  undoAction: ownItem,
  unghost: ownItem,
  // An AI request reaches a model only in the shape feedgrab sends (pages could send anything).
  llm({ req }) {
    try {
      return { req: parseLlmRequest(req) };
    } catch {
      return deny('malformed AI request');
    }
  },
  samplesNeeded(d, from) {
    if (from.host === undefined) return d;
    const ids = (Array.isArray(d.feedIds) ? d.feedIds : []).filter((f) => typeof f === 'string');
    return { ...samplePage(d, from), feedIds: ids.slice(0, 50) };
  },
  saveSample(d, from) {
    if (from.host === undefined) return d;
    return {
      ...samplePage(d, from),
      feedId: text(d.feedId, MAX.id, 'feed'),
      html: text(d.html, SAMPLE_MAX_CHARS, 'sample (too large)'),
    };
  },
  openGrabWindow(d, from) {
    if (from.host === undefined) return d;
    const { tabId } = from;
    if (tabId === undefined) return deny('bad grab window request');
    return { token: text(d.token, MAX.id, 'grab window request'), tabId };
  },

  // Both only show the user something, and give nothing about their library away.
  claimUpgradeNotice: () => undefined,
  openUpgrades: () => undefined,

  runAction: ownPages(({ tabId: _, ...d }, from) => ({ ...d, ...tabOf(from) })),
  savePage: ownPages((d, from) => {
    const actionId = text(d.actionId, MAX.short, 'action');
    if (d.snoozeUntil !== undefined && !Number.isFinite(d.snoozeUntil)) deny('bad snooze end');
    const keys = (Array.isArray(d.keys) ? d.keys : []).filter(
      (k) => typeof k === 'string' && k.length <= MAX.id + 254,
    );
    return { ...d, actionId, draft: draftOf(d.draft, from), keys: keys.slice(0, MAX.ids) };
  }),
  setState: ownPages(),
  listItems: ownPages(),
  openDashboard: ownPages(),
  runUpgrade: ownPages(),
  addSite: ownPages(),
  checkAi: ownPages(),
  enrich: ownPages(),
  searchSemantic: ownPages(),
  reindex: ownPages(),
  aiJob: ownPages(),
  aiAll: ownPages(),
  digest: ownPages(),
  ask: ownPages(),
  forget: ownPages(),
  browserModel: ownPages(),
};

/**
 * Checks a message before its handler runs and returns the (cleaned) data, by the message's rule.
 * Content scripts may send only feed messages, and only about their own page's host.
 */
export function guard<K extends Message>(
  type: K,
  data: Data<K>,
  sender: Sender,
  extBase?: string,
): Data<K> {
  const tab = (sender.tab as { id?: unknown } | undefined)?.id;
  const from: From = typeof tab === 'number' ? { tabId: tab } : {};
  if (isContentScript(sender, extBase)) {
    try {
      from.host = new URL(sender.url ?? '').hostname;
    } catch {
      deny('unknown sender');
    }
  }
  const rule: Rule<K> | undefined = Object.hasOwn(RULES, type) ? RULES[type] : undefined;
  return rule ? rule(data, from) : deny(`unknown message ${type}`);
}
