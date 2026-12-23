import type { ActionResult } from '../actions/run';
import { sendMessage } from '../messaging';
import type { GhostDraft, GhostItem, ItemState } from '../store/db';
import { errorText } from '../util';

/** Of some feed items: the ids to hide, and the pinned action of the ones that stay. */
export interface FeedState {
  hidden: string[];
  pins: Record<string, string>;
  /** The list each hidden item is in (unset: Ghostified). */
  states?: Record<string, ItemState>;
}

/** What the feed runtime needs from the background (faked in tests). */
export interface RuntimeApi {
  isGhosted(host: string, ids: string[]): Promise<FeedState>;
  /** Runs a top-level action on a feed item. */
  act(draft: GhostDraft, actionId: string): Promise<ActionResult>;
  /** Undoes the last action on an item; false when it is too late. */
  undoAction(key: string): Promise<boolean>;
  /** Returns the key to undo it with. */
  unghost(key: string): Promise<string>;
  autoGhostify(draft: GhostDraft): Promise<GhostItem | null>;
  /** Feeds that need a fresh selector-check sample (optional: tests may omit it). */
  samplesNeeded?(siteId: string, feedIds: string[], url: string): Promise<string[]>;
  saveSample?(siteId: string, feedId: string, url: string, html: string): Promise<void>;
}

/** True for the error Chrome throws once the extension reloads under a still-open page. */
export function isContextInvalidated(e: unknown): boolean {
  return /extension context invalidated/i.test(errorText(e));
}

export const messagingApi: RuntimeApi = {
  isGhosted: (host, ids) => sendMessage('isGhosted', { host, ids }),
  act: (draft, actionId) => sendMessage('act', { draft, actionId }),
  undoAction: (key) => sendMessage('undoAction', { key }),
  unghost: (key) => sendMessage('unghost', { key }),
  autoGhostify: (draft) => sendMessage('autoGhostify', draft),
  samplesNeeded: (siteId, feedIds, url) => sendMessage('samplesNeeded', { siteId, feedIds, url }),
  saveSample: (siteId, feedId, url, html) =>
    sendMessage('saveSample', { siteId, feedId, url, html }),
};
