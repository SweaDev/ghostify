import { storage } from 'wxt/utils/storage';
import { db } from './db';

/** What the background indexer is doing (session storage: extension pages only). */
export interface IndexStatus {
  running: boolean;
  /** When the current run started, and how many items were indexed then (for an ETA). */
  startedAt?: number;
  startIndexed?: number;
  /** Why the last run stopped early. */
  error?: string;
}

export const indexStatus = storage.defineItem<IndexStatus>('session:indexStatus', {
  fallback: { running: false },
});

/** Keys of items in the semantic index (`index: 1`), newest first. */
async function indexedKeys(): Promise<string[]> {
  const items = await db.items.where('index').equals(1).toArray();
  return items.sort((a, b) => b.createdAt - a.createdAt).map((i) => i.key);
}

/** Keys of indexed items without an embedding from model `tag`, newest first. */
export async function missingKeys(tag: string): Promise<string[]> {
  const [all, have] = await Promise.all([
    indexedKeys(),
    db.embeddings.where('model').equals(tag).primaryKeys(),
  ]);
  const done = new Set(have);
  return all.filter((k) => !done.has(k));
}

/** Of the items in the semantic index, how many have an embedding from model `tag`. */
export async function indexProgress(tag: string): Promise<{ total: number; indexed: number }> {
  const [total, missing] = await Promise.all([
    db.items.where('index').equals(1).count(),
    missingKeys(tag),
  ]);
  return { total, indexed: total - missing.length };
}
