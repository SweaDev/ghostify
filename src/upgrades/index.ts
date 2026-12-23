import { db } from '../store/db';
import { longerIds } from './10.0.0';
import { doneKey, type Upgrade } from './define';

/** Every upgrade, the latest first. A version that adds one puts its file here (see AGENTS.md). */
export const UPGRADES: readonly Upgrade[] = [longerIds];

export type { Upgrade } from './define';

export type UpgradeStatus =
  | { state: 'available' }
  /** It ran here, then. */
  | { state: 'done'; at: number }
  /** This library never had data from before it. */
  | { state: 'not-needed' };

export async function upgradeStatus(u: Upgrade): Promise<UpgradeStatus> {
  if (await u.needed()) return { state: 'available' };
  const at = (await db.meta.get(doneKey(u.version)))?.value;
  return typeof at === 'number' ? { state: 'done', at } : { state: 'not-needed' };
}

/** Runs the upgrade of `version` unless this library doesn't need it; returns what it did. */
export async function runUpgrade(version: string, now = Date.now()): Promise<string> {
  const u = UPGRADES.find((x) => x.version === version);
  if (!u) throw new Error(`Unknown upgrade ${version}`);
  return (await u.needed()) ? u.run(now) : 'Nothing to upgrade.';
}
