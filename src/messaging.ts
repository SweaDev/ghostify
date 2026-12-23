import { defineExtensionMessaging } from '@webext-core/messaging';
import type { ActionResult } from './actions/run';
import type { CheckResult } from './ai/check';
import type { GhostDraft, GhostItem, ItemState, Readable } from './store/db';
import type { ListQuery } from './store/items';
import type { Purpose } from './store/settings';
import type { UpgradeNotice } from './upgrades/notice';

export type LlmReply =
  { ok: true; res: unknown } | { ok: false; error: { code: string; message: string } };

/** What a semantic search found. */
export interface SearchResult {
  items: GhostItem[];
  /** True when semantic search was not possible and keyword search was used. */
  fallback: boolean;
}

/** What the popup sends to run an action on the open page. */
export interface SavePageRequest {
  /** The page as an item (`extractItem` of feedgrab's description). */
  draft: GhostDraft;
  /** Keys a stored item of this page may have (feedgrab ids); the first stored one is used. */
  keys: string[];
  /** The top-level action to run on the page. */
  actionId: string;
  /** A snooze end picked in the popup; it replaces the action's snooze days. */
  snoozeUntil?: number;
  /** The page's readable article, read from the open tab ("Offline copy"). */
  article?: Readable;
}

export interface ProtocolMap {
  /** Of `ids` on `host`: the ones to hide (with their list), and the pinned action of the rest. */
  isGhosted(data: { host: string; ids: string[] }): {
    hidden: string[];
    pins: Record<string, string>;
    states: Record<string, ItemState>;
  };
  /** Runs the Ghostify action on a feed item. */
  ghostify(data: GhostDraft): GhostItem;
  /**
   * From a feed: runs a top-level action on an item. From a web page (`fromPage`, set by the guard)
   * only Ghostify, the site's tray actions and the item's pinned action are allowed. `tabId` is
   * the sender's tab, set by the guard.
   */
  act(data: {
    draft: GhostDraft;
    actionId: string;
    fromPage?: boolean;
    tabId?: number;
  }): ActionResult;
  /** From a Ghostify page: runs a top-level action on a stored item (`tabId`: as for `act`). */
  runAction(data: { key: string; actionId: string; tabId?: number }): ActionResult;
  /** Undoes the last action on an item (within a minute); false when too late. */
  undoAction(data: { key: string }): boolean;
  /** Returns the key the item was stored under, for `undoAction`. */
  unghost(data: { key: string }): string;
  /** Ghostify by an auto rule (no AI work); null when the user rescued the item before. */
  autoGhostify(data: GhostDraft): GhostItem | null;
  setState(data: { key: string; state: ItemState; snoozeUntil?: number }): GhostItem;
  listItems(data: ListQuery): GhostItem[];
  /** From the popup: runs an action on the open page (on its stored item when there is one). */
  savePage(data: SavePageRequest): { key: string; item: GhostItem | null };
  openDashboard(): void;
  /** The upgrade a page should tell the user about, once in total (null: none). */
  claimUpgradeNotice(): UpgradeNotice | null;
  /** Opens Settings → General at the upgrades (the notice's button). */
  openUpgrades(): void;
  /** From Settings: runs a version's upgrade; returns what it did. */
  runUpgrade(data: { version: string }): string;
  /** Feeds of a site (on the sender's page) that need a fresh selector-check sample. */
  samplesNeeded(data: { siteId: string; feedIds: string[]; url: string }): string[];
  /** Stores a feed sample (feedgrab `captureSample`) for checking selectors in Settings. */
  saveSample(data: { siteId: string; feedId: string; url: string; html: string }): void;
  /** Injects the add/edit-site picker into a tab. */
  addSite(data: { tabId: number }): void;
  /** From the Grab panel's page agent: show the panel in its own window. */
  openGrabWindow(data: { token: string; tabId?: number }): void;
  /** Tries the model configured for a purpose (AI settings "Test"). */
  checkAi(data: { purpose: Purpose }): CheckResult;
  /** Re-generates an item's summary and tags. */
  enrich(data: { key: string }): void;
  /** Ranks items by meaning; keyword fallback when AI is off or fails. */
  searchSemantic(data: { query: string; filters: ListQuery }): SearchResult;
  /** Embeds items that have no embedding for the current model; returns how many. */
  reindex(): number;
  /** feedgrab LLM proxy (createLlmProxy in content scripts); keys stay in the background. */
  llm(data: { req: unknown }): LlmReply;
  /** Pause, resume or stop one AI job from the activity log. */
  aiJob(data: { id: string; action: 'pause' | 'resume' | 'stop' }): void;
  /** Pause, resume or stop all AI work. */
  aiAll(data: { action: 'pause' | 'resume' | 'stop' }): void;
  /** Streams a digest of an item's content (grabbed or feed text) into `contents`. */
  digest(data: { key: string }): void;
  /** Asks a question about an item's content; the answer streams into `contents.qa`. */
  ask(data: { key: string; question: string }): string;
  /** Removes a question from an item's thread. */
  forget(data: { key: string; qaId: string }): void;
  /** Starts downloading (progress in `session:browserDownloads`) or deletes an in-browser model. */
  browserModel(data: { action: 'download' | 'delete'; purpose: Purpose; model: string }): void;
}

export const { sendMessage, onMessage, removeAllListeners } =
  defineExtensionMessaging<ProtocolMap>();
