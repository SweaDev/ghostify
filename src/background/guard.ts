import {
  CONTENT_KINDS,
  type ContentKind,
  type ImageInfo,
  MEDIA_KINDS,
  type MediaInfo,
} from 'feedgrab';
import { parseLlmRequest } from 'feedgrab/llm';
import { browser } from 'wxt/browser';
import type { ProtocolMap } from '../messaging';
import type { GhostDraft, PageRole } from '../store/db';
import { SAMPLE_MAX_CHARS } from '../store/samples';
import { safeUrl as absoluteUrl } from '../util';

export interface Sender {
  url?: string;
  tab?: unknown;
}

/** What content scripts (running on sites) may ask the background for. */
export const CONTENT_MESSAGES = new Set<keyof ProtocolMap>([
  'isGhosted',
  'ghostify',
  'act',
  'undoAction',
  'autoGhostify',
  'unghost',
  'llm',
  'samplesNeeded',
  'saveSample',
  'openGrabWindow',
]);

const MAX = {
  id: 200,
  title: 300,
  excerpt: 2000,
  author: 120,
  url: 2048,
  ids: 500,
  images: 8,
  html: 20_000,
  short: 60,
};
const KINDS = new Set<ContentKind>(CONTENT_KINDS);
const PAGE_ROLES = new Set<PageRole>(['item', 'feed', 'page']);
const PLAYABLE = new Set<MediaInfo['kind']>(MEDIA_KINDS);

/** A content script: it runs in a tab and its URL is the page's, not an extension page. */
export function isContentScript(sender: Sender, extBase = browser.runtime.getURL('/')): boolean {
  return !!sender.tab && !sender.url?.startsWith(extBase);
}

const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.slice(0, n) : '');

/** Only absolute http(s) links. */
export const safeUrl = (u: unknown): string | undefined =>
  typeof u === 'string' && u.length <= MAX.url ? absoluteUrl(u) : undefined;

const size = (n: unknown) => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) && v > 0 && v < 1e6 ? v : undefined;
};

function cleanImages(list: unknown): ImageInfo[] | undefined {
  if (!Array.isArray(list)) return undefined;
  const out: ImageInfo[] = [];
  for (const i of list.slice(0, MAX.images) as Partial<ImageInfo>[]) {
    const src = safeUrl(i?.src);
    if (!src) continue;
    const img: ImageInfo = { src };
    const srcset = typeof i.srcset === 'string' ? clip(i.srcset, MAX.url * 2) : '';
    if (srcset) img.srcset = srcset;
    const alt = clip(i.alt, MAX.title);
    if (alt) img.alt = alt;
    const width = size(i.width);
    const height = size(i.height);
    if (width) img.width = width;
    if (height) img.height = height;
    out.push(img);
  }
  return out.length ? out : undefined;
}

function cleanMedia(m: unknown): MediaInfo | undefined {
  const v = m as Partial<MediaInfo> | undefined;
  if (!v || !PLAYABLE.has(v.kind as MediaInfo['kind'])) return undefined;
  const out: MediaInfo = { kind: v.kind as MediaInfo['kind'] };
  for (const k of ['url', 'embedUrl', 'poster'] as const) {
    const u = safeUrl(v[k]);
    if (u) out[k] = u;
  }
  for (const k of ['mime', 'provider', 'providerId'] as const) {
    const s = clip(v[k], k === 'providerId' ? MAX.id : MAX.short);
    if (s) out[k] = s;
  }
  for (const k of ['duration', 'width', 'height'] as const) {
    const n = size(v[k]);
    if (n) out[k] = n;
  }
  return out;
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** A draft with bounded strings and only http(s) links. */
export function cleanDraft(d: GhostDraft): GhostDraft {
  const auto = d.auto && {
    ruleId: clip(d.auto.ruleId, MAX.id),
    criteria: clip(d.auto.criteria, MAX.title),
    confidence: Math.max(0, Math.min(1, Number(d.auto.confidence) || 0)),
  };
  const images = cleanImages(d.images);
  const media = cleanMedia(d.media);
  return {
    id: clip(d.id, MAX.id),
    host: clip(d.host, 253),
    siteId: clip(d.siteId, MAX.id),
    view: d.view === 'loggedIn' || d.view === 'loggedOut' ? d.view : 'any',
    ...(d.feedId && { feedId: clip(d.feedId, MAX.id) }),
    title: clip(d.title, MAX.title) || 'Untitled',
    excerpt: clip(d.excerpt, MAX.excerpt),
    url: safeUrl(d.url),
    image: safeUrl(d.image),
    author: d.author ? clip(d.author, MAX.author) : undefined,
    ...(auto && { auto }),
    ...(d.kind && KINDS.has(d.kind) && { kind: d.kind }),
    ...(typeof d.publishedAt === 'string' &&
      ISO.test(d.publishedAt) && { publishedAt: d.publishedAt }),
    ...(images && { images }),
    ...(media && { media }),
    ...(typeof d.html === 'string' && d.html.length <= MAX.html && { html: d.html }),
    ...(d.page && PAGE_ROLES.has(d.page) && { page: d.page }),
    ...(typeof d.siteName === 'string' && d.siteName && { siteName: clip(d.siteName, MAX.author) }),
  };
}

const deny = (why: string): never => {
  throw new Error(`Ghostify: ${why}`);
};

/**
 * Checks a message before its handler runs and returns the (cleaned) data. Extension pages may
 * send anything; content scripts only feed messages, and only about their own page's host.
 */
export function guard<K extends keyof ProtocolMap>(
  type: K,
  data: Parameters<ProtocolMap[K]>[0],
  sender: Sender,
  extBase?: string,
): Parameters<ProtocolMap[K]>[0] {
  const isDraft = type === 'ghostify' || type === 'autoGhostify';
  let clean: unknown = isDraft ? cleanDraft(data as GhostDraft) : data;
  // Steps that open links use the sender's tab; a sender can't name another one.
  const senderTab = (sender.tab as { id?: unknown } | undefined)?.id;
  const tab = typeof senderTab === 'number' ? { tabId: senderTab } : {};
  if (type === 'act') {
    const d = data as { draft: GhostDraft; actionId: unknown };
    if (typeof d.actionId !== 'string' || d.actionId.length > MAX.short) deny('bad action');
    // Auto-rule labels only come with autoGhostify.
    const { auto: _, ...draft } = cleanDraft(d.draft);
    clean = { draft, actionId: d.actionId, ...tab };
  }
  if (type === 'runAction') {
    const { tabId: _, ...d } = data as { key: string; actionId: string; tabId?: unknown };
    clean = { ...d, ...tab };
  }
  if (type === 'savePage') {
    const d = data as { draft: GhostDraft; keys: unknown; actionId: unknown; snoozeUntil: unknown };
    if (typeof d.actionId !== 'string' || d.actionId.length > MAX.short) deny('bad action');
    if (d.snoozeUntil !== undefined && !Number.isFinite(d.snoozeUntil)) deny('bad snooze end');
    const keys = (Array.isArray(d.keys) ? d.keys : []).filter(
      (k): k is string => typeof k === 'string' && k.length <= MAX.id + 254,
    );
    clean = { ...(data as object), draft: cleanDraft(d.draft), keys: keys.slice(0, MAX.ids) };
  }
  // An AI request reaches a model only in the shape feedgrab sends (pages could send anything).
  if (type === 'llm') {
    try {
      clean = { req: parseLlmRequest((data as { req?: unknown }).req) };
    } catch {
      deny('malformed AI request');
    }
  }
  if (!isContentScript(sender, extBase)) return clean as never;
  if (!CONTENT_MESSAGES.has(type)) deny(`${type} is not allowed from web pages`);
  let host = '';
  try {
    host = new URL(sender.url ?? '').hostname;
  } catch {
    deny('unknown sender');
  }
  if (isDraft && (clean as GhostDraft).host !== host) deny('host mismatch');
  // The handler then checks that a page may run the action (Ghostify, its tray, or a pin).
  if (type === 'act') {
    const c = clean as { draft: GhostDraft; actionId: string };
    if (c.draft.host !== host) deny('host mismatch');
    return { ...c, fromPage: true } as never;
  }
  if (type === 'undoAction' && !(data as { key: string }).key?.startsWith(`${host}:`))
    deny('host mismatch');
  if (type === 'isGhosted') {
    const d = data as { host: string; ids: string[] };
    if (d.host !== host) deny('host mismatch');
    return { host, ids: (Array.isArray(d.ids) ? d.ids : []).slice(0, MAX.ids) } as never;
  }
  if (type === 'unghost' && !(data as { key: string }).key?.startsWith(`${host}:`))
    deny('host mismatch');
  if (type === 'openGrabWindow') {
    const tabId = (sender.tab as { id?: number } | undefined)?.id;
    const token = (data as { token?: unknown }).token;
    if (typeof tabId !== 'number' || typeof token !== 'string') deny('bad grab window request');
    return { token, tabId } as never;
  }
  if (type === 'samplesNeeded' || type === 'saveSample') {
    const d = data as {
      siteId: unknown;
      feedId?: unknown;
      feedIds?: unknown;
      url: unknown;
      html?: unknown;
    };
    const url = safeUrl(d.url);
    if (!url || new URL(url).hostname !== host) deny('host mismatch');
    if (typeof d.siteId !== 'string' || d.siteId.length > MAX.id) deny('bad site');
    if (type === 'samplesNeeded') {
      const ids = (Array.isArray(d.feedIds) ? d.feedIds : []).filter((f) => typeof f === 'string');
      return { siteId: d.siteId, url, feedIds: ids.slice(0, 50) } as never;
    }
    if (typeof d.feedId !== 'string' || d.feedId.length > MAX.id) deny('bad feed');
    if (typeof d.html !== 'string' || d.html.length > SAMPLE_MAX_CHARS) deny('sample too large');
    return { siteId: d.siteId, feedId: d.feedId, url, html: d.html } as never;
  }
  return clean as never;
}
