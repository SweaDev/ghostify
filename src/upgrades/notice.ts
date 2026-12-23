import { storage } from 'wxt/utils/storage';
import { serializer } from '../util';
import { UPGRADES, upgradeStatus } from '.';

/**
 * The versions whose upgrade this browser was told about, or had no use for. Not a setting: backups
 * leave it out and resets keep it, since the notice shows once for good.
 */
const noticed = storage.defineItem<string[]>('local:upgradesNoticed', { fallback: [] });

export interface UpgradeNotice {
  version: string;
  title: string;
}

const write = serializer('upgrades-noticed');

/**
 * The upgrade to tell the user about now, or null. Each is given out once, however many pages ask:
 * the first active site that is looked at after an update shows it.
 */
export const claimNotice = (): Promise<UpgradeNotice | null> =>
  write(async () => {
    const known = await noticed.getValue();
    const fresh = UPGRADES.filter((u) => !known.includes(u.version));
    if (!fresh.length) return null;
    const open = [];
    for (const u of fresh) if ((await upgradeStatus(u)).state === 'available') open.push(u);
    // Older ones are in the same place, so the latest speaks for all.
    await noticed.setValue([...known, ...fresh.map((u) => u.version)]);
    return open[0] ? { version: open[0].version, title: open[0].title } : null;
  });
