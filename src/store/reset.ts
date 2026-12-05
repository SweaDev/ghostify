import { storage } from 'wxt/utils/storage';
import { ensureDefaultSites } from '../sites/registry';
import { SETTINGS_KEYS } from './backup';
import { db } from './db';
import { rehomeOrphans } from './items';
import { getSettings } from './settings';
import { takeSnapshot } from './snapshots';

/** `settings`: sites, settings, preferences and API keys. `all`: those and every main-database table. */
export type ResetScope = 'settings' | 'all';

/**
 * Puts Ghostify back to how it was installed, after a `before-reset` snapshot (which can undo it,
 * API keys aside). Snapshots and downloaded browser models stay. Items in tabs the default
 * settings don't have move to Ghostified.
 */
export async function factoryReset(scope: ResetScope, now = Date.now()): Promise<void> {
  await takeSnapshot('before-reset', now);
  const tables = scope === 'all' ? db.tables : [db.secrets];
  await db.transaction('rw', tables, () => Promise.all(tables.map((t) => t.clear())));
  await storage.removeItems([...SETTINGS_KEYS]);
  await ensureDefaultSites();
  await rehomeOrphans(
    (await getSettings()).tabs.list.map((t) => t.id),
    now,
  );
}
