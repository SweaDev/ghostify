import { Dexie, type EntityTable } from 'dexie';
import type { ContentKind, ImageInfo, MediaInfo } from 'feedgrab';
import type { View } from '../sites/model';

/** The built-in lists. */
export type BuiltinState = 'queued' | 'ghost' | 'bookmark' | 'later' | 'snoozed' | 'viewed';
/** The list an item is in: a built-in one, or a tab of the user's own (`tab-…`). */
export type ItemState = BuiltinState | `tab-${string}`;

/** What a page saved from the popup is (feedgrab `describePageItem`): a feed, an item of one, or neither. */
export type PageRole = 'item' | 'feed' | 'page';

export const ITEM_STATES: readonly BuiltinState[] = [
  'queued',
  'ghost',
  'bookmark',
  'later',
  'snoozed',
  'viewed',
];

export interface GhostItem {
  /** `${host}:${id}` */
  key: string;
  /** feedgrab FeedItem.id (hash of the canonical permalink or text); short or long, see `id-format.ts`. */
  id: string;
  host: string;
  siteId: string;
  view: View;
  /** feedgrab feed the item came from (items from before 1.9.0 have none). */
  feedId?: string;
  url?: string;
  title: string;
  excerpt: string;
  image?: string;
  author?: string;
  /** feedgrab content kind; unset means `post` (items from before 1.10.0). */
  kind?: ContentKind;
  /** ISO 8601 publication date, when the item states one. */
  publishedAt?: string;
  /** The item's images (feedgrab), at most 8. */
  images?: ImageInfo[];
  /** Playable attributes of a video, audio or PDF item (feedgrab); media is never downloaded. */
  media?: MediaInfo;
  /** In-feed content HTML of a post or image (feedgrab-cleaned); sanitize before rendering. */
  html?: string;
  /** Saved from the popup as the open page: feedgrab's role for it (unset: from a feed). */
  page?: PageRole;
  /** The page's site name (`og:site_name`), for pages saved from the popup. */
  siteName?: string;
  state: ItemState;
  snoozeUntil?: number;
  /** Snoozed before v4: becomes a hidden bookmark when the snooze ends (else it is unghostified). */
  snoozeEnd?: 'bookmark';
  /** Retired in v4 (was: back from snooze). */
  returnedAt?: number;
  /** Set: the item stays on the site with this top-level action's button pinned. Unset: hidden. */
  pin?: string;
  /** In the semantic index (an `ai-index` step ran); the backfill embeds only these. */
  index?: 1;
  /** Position in Later, ascending. */
  order?: number;
  /** When it was added to Queued (Queued groups its items by this day). */
  queuedAt?: number;
  auto?: { ruleId: string; criteria: string; confidence: number };
  summary?: string;
  tags?: string[];
  createdAt: number;
  updatedAt: number;
}

/** What a content script knows about an item when it ghostifies it. */
export type GhostDraft = Pick<GhostItem, 'id' | 'host' | 'siteId' | 'view' | 'title' | 'excerpt'> &
  Partial<
    Pick<
      GhostItem,
      | 'feedId'
      | 'url'
      | 'image'
      | 'author'
      | 'auto'
      | 'kind'
      | 'publishedAt'
      | 'images'
      | 'media'
      | 'html'
      | 'page'
      | 'siteName'
    >
  >;

export interface Embedding {
  key: string;
  model: string;
  dim: number;
  vector: number[];
}

/** API keys live here (extension origin only), never in storage.local, which content scripts can read. */
export interface Secret {
  id: 'openai' | 'openrouter' | 'gemini';
  value: string;
}

export interface DecisionRow {
  /** sha256 of [model, criteria, item text] */
  key: string;
  at: number;
  answer: { exclude: boolean; criteriaIndex?: number; confidence: number };
}

export type JobKind =
  'enrich' | 'embed' | 'search' | 'decision' | 'detect' | 'check' | 'digest' | 'ask';
export type JobStatus = 'queued' | 'running' | 'paused' | 'done' | 'failed' | 'stopped';

/** One AI call, as shown in the AI activity log (see `src/background/ai-queue.ts`). */
export interface AiJob {
  id: string;
  kind: JobKind;
  /** What it is about, e.g. an item title. */
  label: string;
  itemKey?: string;
  /** `provider:model` */
  model?: string;
  status: JobStatus;
  /** False for jobs a caller is waiting on (decision, search, test): pausing them stops them. */
  pausable: boolean;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  /** System prompt and input (truncated). */
  system?: string;
  input?: string;
  output?: string;
  error?: string;
}

export interface QaEntry {
  id: string;
  q: string;
  a: string;
  at: number;
  jobId?: string;
  error?: string;
}

/** Full content grabbed from an item's page (reader view), plus AI notes on it. */
export interface ContentRow {
  key: string;
  url: string;
  title: string;
  byline?: string;
  siteName?: string;
  /** Sanitized article HTML. */
  html: string;
  text: string;
  fetchedAt: number;
  digest?: string;
  digestAt?: number;
  digestJob?: string;
  digestError?: string;
  qa?: QaEntry[];
}

/** An article as it is read from a page, before it is stored for an item. */
export type Readable = Pick<ContentRow, 'title' | 'byline' | 'siteName' | 'html' | 'text'>;

/** A stripped-down copy of one feed (feedgrab `captureSample`), to check edited selectors. */
export interface SampleRow {
  /** `siteId|feedId` */
  key: string;
  siteId: string;
  feedId: string;
  /** Page the sample came from (base for its relative links). */
  url: string;
  html: string;
  capturedAt: number;
}

/** A small local copy of an item's image, so cards still show when the site's link expires. */
export interface ThumbRow {
  key: string;
  /** Encoded image bytes (webp or jpeg), at most 64 KB. */
  data: ArrayBuffer;
  type: string;
  width: number;
  height: number;
  /** The image URL it was made from. */
  src: string;
  at: number;
}

/** A fact about the library itself: its id format, and when an upgrade ran. */
export interface MetaRow {
  key: string;
  value: unknown;
}

export const db = new Dexie('ghostify') as Dexie & {
  items: EntityTable<GhostItem, 'key'>;
  embeddings: EntityTable<Embedding, 'key'>;
  secrets: EntityTable<Secret, 'id'>;
  /** Items the user rescued from an auto-ghostify rule ("Not this"); rules skip them. */
  kept: EntityTable<{ key: string; at: number }, 'key'>;
  /** Cached decision-model answers (see `src/ai/decision-cache.ts`). */
  decisions: EntityTable<DecisionRow, 'key'>;
  aiJobs: EntityTable<AiJob, 'id'>;
  contents: EntityTable<ContentRow, 'key'>;
  samples: EntityTable<SampleRow, 'key'>;
  thumbs: EntityTable<ThumbRow, 'key'>;
  meta: EntityTable<MetaRow, 'key'>;
};

db.version(1).stores({
  items: 'key, state, host, createdAt, snoozeUntil, *tags',
  embeddings: 'key',
});
db.version(2).stores({ secrets: 'id' });
db.version(3).stores({ kept: 'key' });
db.version(4).stores({ embeddings: 'key, model' });
db.version(5).stores({ decisions: 'key, at' });
db.version(6).stores({ aiJobs: 'id, createdAt, status', contents: 'key' });
db.version(7).stores({
  items: 'key, state, host, createdAt, snoozeUntil, *tags, [state+createdAt]',
});
db.version(8).stores({ samples: 'key, siteId' });
db.version(9).stores({
  items: 'key, state, host, createdAt, snoozeUntil, *tags, [state+createdAt], kind',
});
db.version(10).stores({ thumbs: 'key' });
db.version(11)
  .stores({
    items:
      'key, state, host, createdAt, snoozeUntil, *tags, [state+createdAt], kind, [state+order], index',
  })
  .upgrade((tx) =>
    tx
      .table<GhostItem, string>('items')
      .toCollection()
      .modify((i) => {
        upgradeItem(i);
      }),
  );
db.version(12).stores({ meta: 'key' });

/**
 * One pre-v4 item in v4 terms (in place): hand-ghostified items behaved like Bookmark + Hide, snoozes
 * come back as hidden bookmarks, everything was indexed, and Later is ordered by creation time.
 */
export function upgradeItem(i: GhostItem): GhostItem {
  if (i.state === 'ghost' && !i.auto) i.state = 'bookmark';
  if (i.state === 'snoozed') i.snoozeEnd = 'bookmark';
  if (i.state === 'later' && i.order === undefined) i.order = i.createdAt;
  i.index = 1;
  delete i.returnedAt;
  return i;
}
