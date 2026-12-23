import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';
import { ensureDefaultSites } from '../sites/registry';
import { isRecord } from '../util';
import { db, type GhostItem, upgradeItem } from './db';
import { idFormat, inFormat } from './id-format';
import { rehomeOrphans } from './items';
import {
  applyPreferences,
  PREFERENCE_KEYS,
  type Preferences,
  pickPreferences,
} from './preferences';
import { getSettings, updateSettings } from './settings';

/**
 * `data`: Ghostified items only. `preferences`: the visible part of settings (`Preferences`).
 * `settings`: sites, settings and preferences (`SETTINGS_KEYS`).
 * `full`: every table but secrets and thumbs, plus what `settings` holds.
 * A new setting, preference or table must work here and in `factoryReset` (see AGENTS.md).
 */
export type BackupKind = 'data' | 'preferences' | 'settings' | 'full';
const KINDS = new Set<unknown>(['data', 'preferences', 'settings', 'full']);

export interface Backup {
  format: 'ghostify-backup';
  kind: BackupKind;
  /** Ghostify version that made it. */
  app: string;
  /** Dexie schema version of the database it was read from. */
  dbVersion: number;
  createdAt: number;
  /** Empty in settings backups. */
  tables: Record<string, unknown[]>;
  /** Settings and full backups: `SETTINGS_KEYS`; preferences backups: `PREFERENCE_KEYS` (null = unset). */
  storage?: Record<string, unknown>;
  /** Preferences backups only. */
  preferences?: Preferences;
}

const DATA_TABLES = ['items', 'kept'];
/** API keys never leave the browser. */
// Thumbnails are binary and can be fetched again, so no backup holds them.
const SKIPPED = new Set(['secrets', 'thumbs']);
/** A log and a cache: snapshots leave them out, and restoring one keeps the current ones. */
const CACHES = new Set(['aiJobs', 'decisions']);
/** Storage keys of sites, settings and preferences: what a settings backup holds and a reset clears. */
export const SETTINGS_KEYS = [
  'local:settings',
  'local:sites',
  'local:grabDock',
  'local:grabAdvanced',
  'local:showHidden',
  'local:aiPaused',
] as const;

const tableNames = (kind: BackupKind) =>
  kind === 'data'
    ? DATA_TABLES
    : kind === 'settings' || kind === 'preferences'
      ? []
      : db.tables.map((t) => t.name).filter((n) => !SKIPPED.has(n));

/** Reads a backup of the main database; `caches: false` (snapshots) leaves out the AI log and decisions. */
export async function createBackup(
  kind: BackupKind,
  now = Date.now(),
  opts: { caches?: boolean } = {},
): Promise<Backup> {
  const names = tableNames(kind).filter((n) => opts.caches !== false || !CACHES.has(n));
  const tables: Record<string, unknown[]> = {};
  if (names.length)
    await db.transaction('r', names, async () => {
      for (const n of names) tables[n] = await db.table(n).toArray();
    });
  const backup: Backup = {
    format: 'ghostify-backup',
    kind,
    app: browser.runtime.getManifest().version,
    dbVersion: db.verno,
    createdAt: now,
    tables,
  };
  if (kind !== 'data') {
    const keys = kind === 'preferences' ? PREFERENCE_KEYS : SETTINGS_KEYS;
    const values = await Promise.all(keys.map((k) => storage.getItem(k)));
    backup.storage = Object.fromEntries(keys.map((k, i) => [k, values[i] ?? null]));
  }
  if (kind === 'preferences') backup.preferences = pickPreferences(await getSettings());
  return backup;
}

/** Validates a backup file's JSON; throws a readable error. */
export function parseBackup(raw: unknown): Backup {
  const b = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!isRecord(b) || b.format !== 'ghostify-backup') throw new Error('Not a Ghostify backup.');
  if (!KINDS.has(b.kind)) throw new Error('Unknown backup kind.');
  if (!isRecord(b.tables) || !Object.values(b.tables).every(Array.isArray))
    throw new Error('The backup has no tables.');
  for (const [name, rows] of Object.entries(b.tables)) {
    if (SKIPPED.has(name)) throw new Error(`Backups never hold ${name}.`);
    if (!(rows as unknown[]).every(isRecord)) throw new Error(`Bad rows in ${name}.`);
  }
  if (b.storage !== undefined && !isRecord(b.storage)) throw new Error('Bad storage in backup.');
  if (b.kind === 'preferences' && !isRecord(b.preferences))
    throw new Error('The backup has no preferences.');
  if (Number(b.dbVersion) > db.verno)
    throw new Error('This backup is from a newer Ghostify. Update Ghostify to restore it.');
  return {
    format: 'ghostify-backup',
    kind: b.kind as BackupKind,
    app: String(b.app ?? ''),
    dbVersion: Number(b.dbVersion) || 0,
    createdAt: Number(b.createdAt) || 0,
    tables: b.tables as Record<string, unknown[]>,
    ...(b.storage !== undefined && { storage: b.storage as Record<string, unknown> }),
    ...(b.kind === 'preferences' && { preferences: b.preferences as Preferences }),
  };
}

/** Rows whose primary key is a string (as every table here uses). */
function keyed(name: string, rows: unknown[]): Record<string, unknown>[] {
  const key = db.table(name).schema.primKey.keyPath as string;
  return (rows as Record<string, unknown>[]).filter((r) => typeof r[key] === 'string');
}

/** Rows of `name` from `b`, with items from before v4 (schema < 11) mapped to its states. */
function rowsOf(b: Backup, name: string): Record<string, unknown>[] {
  const rows = keyed(name, b.tables[name] ?? []);
  if (name !== 'items' || b.dbVersion >= 11) return rows;
  return rows.map((r) => upgradeItem({ ...r } as unknown as GhostItem) as unknown as typeof r);
}

/**
 * Applies a backup. Data backups merge by key (a row replaces an existing one only when its
 * `updatedAt` is newer), under the ids this library has; full backups replace every table but secrets and thumbs,
 * the id format too. Settings and
 * full backups then replace the sites, settings and preferences they hold, and built-in sites get
 * this version's feeds and pages. Tables this version doesn't know are skipped. Items in a tab
 * that the settings don't have (any more) move to Ghostified. Preferences backups only apply
 * their preferences to the actions and tabs this install has.
 */
export async function applyBackup(b: Backup): Promise<void> {
  if (b.kind === 'preferences') {
    await updateSettings((s) => applyPreferences(s, b.preferences));
    await applyStorage(b, PREFERENCE_KEYS);
    return;
  }
  await applyTables(b);
  if (b.kind !== 'data') {
    await applyStorage(b, SETTINGS_KEYS);
    await ensureDefaultSites();
  }
  await rehomeOrphans((await getSettings()).tabs.list.map((t) => t.id));
}

/** The last changed row of each key: two posts of a long-id library can share a short one. */
function onePerKey(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  const byKey = new Map<unknown, Record<string, unknown>>();
  for (const r of rows) {
    const other = byKey.get(r.key);
    if (!other || Number(r.updatedAt ?? 0) >= Number(other.updatedAt ?? 0)) byKey.set(r.key, r);
  }
  return [...byKey.values()];
}

async function applyTables(b: Backup): Promise<void> {
  if (b.kind === 'data') {
    // Under the ids this library has, whichever the backup was made with.
    const format = await idFormat();
    const here = (rows: Record<string, unknown>[]) =>
      rows.map((r) => inFormat(r as { key: string }, format) as Record<string, unknown>);
    const items = onePerKey(here(rowsOf(b, 'items')));
    const kept = onePerKey(here(keyed('kept', b.tables.kept ?? [])));
    await db.transaction('rw', db.items, db.kept, async () => {
      const existing = await db.items.bulkGet(items.map((r) => r.key as string));
      const newer = items.filter(
        (r, i) => !existing[i] || Number(r.updatedAt ?? 0) > (existing[i]?.updatedAt ?? 0),
      );
      // biome-ignore lint/suspicious/noExplicitAny: rows come from a validated backup
      await db.items.bulkPut(newer as any);
      const have = await db.kept.bulkGet(kept.map((r) => r.key as string));
      // biome-ignore lint/suspicious/noExplicitAny: rows come from a validated backup
      await db.kept.bulkPut(kept.filter((_, i) => !have[i]) as any);
    });
    return;
  }
  if (b.kind === 'settings') return;
  const names = tableNames('full');
  await db.transaction('rw', [...names, 'thumbs'], async () => {
    for (const n of names) {
      if (CACHES.has(n) && !b.tables[n]) continue;
      await db.table(n).clear();
      if (b.tables[n]) await db.table(n).bulkAdd(rowsOf(b, n));
    }
    // Thumbnails aren't backed up: keep those of items the backup holds, drop the rest.
    const keys = new Set(await db.items.toCollection().primaryKeys());
    await db.thumbs.filter((t) => !keys.has(t.key)).delete();
  });
}

/** Keys the backup lacks (older backups have only sites and settings) stay as they are. */
async function applyStorage(b: Backup, keys: readonly `local:${string}`[]): Promise<void> {
  for (const k of keys) {
    if (!b.storage || !(k in b.storage)) continue;
    const v = b.storage[k];
    if (v == null) await storage.removeItem(k);
    else await storage.setItem(k, v);
  }
}
