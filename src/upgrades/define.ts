import { db } from '../store/db';

/**
 * A change to stored data that a Ghostify version offers. It never runs by itself: until the user
 * runs it in Settings → General → Upgrades, Ghostify works with the data as it is.
 */
export interface Upgrade {
  /** The version that brought it. */
  version: string;
  title: string;
  /** What it changes and why, one paragraph each. */
  about: string[];
  /** Whether this library's data is still from before it. */
  needed(): Promise<boolean>;
  /** Runs it, after a snapshot and all or nothing; returns what it did. */
  run(now?: number): Promise<string>;
}

/** Records that an upgrade ran; its `run` calls this in the transaction that changes the data. */
export const markDone = (version: string, now: number) =>
  db.meta.put({ key: doneKey(version), value: now });

export const doneKey = (version: string) => `upgrade:${version}`;
