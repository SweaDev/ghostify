import { db } from '../store/db';
import { longIdOf, readIdFormat, setIdFormat } from '../store/id-format';
import { itemKey, splitKey } from '../store/keys';
import { MOVE_TABLES, moveItems } from '../store/move';
import { takeSnapshot } from '../store/snapshots';
import { markDone, type Upgrade } from './define';

const VERSION = '10.0.0';

/** Longer post ids (feedgrab 0.16): every post saved with its link moves to its long id. */
export const longerIds: Upgrade = {
  version: VERSION,
  title: 'Longer post ids',
  about: [
    'Ghostify tells posts apart by a short id made from their link. In a large library two different posts can get the same one, and then a new post is hidden by mistake. The upgrade gives every post a much longer id.',
    'It moves your posts with their summaries, read pages and thumbnails. A post saved without a link follows the next time you see it on its site.',
  ],
  needed: async () => (await readIdFormat()) === 'short',
  async run(now = Date.now()) {
    await takeSnapshot('before-upgrade', now);
    const moved = await db.transaction('rw', [...MOVE_TABLES(), db.meta], async () => {
      const items = await db.items.toArray();
      const moves = items.flatMap((i) => {
        const id = longIdOf(i);
        return id ? [{ from: i.key, to: itemKey(splitKey(i.key).host, id), id }] : [];
      });
      const n = await moveItems(moves);
      await setIdFormat('long');
      await markDone(VERSION, now);
      return { n, left: items.length - n };
    });
    const posts = (n: number) => `${n} ${n === 1 ? 'post' : 'posts'}`;
    return `${posts(moved.n)} upgraded.${
      moved.left ? ` ${posts(moved.left)} without a link will follow on their sites.` : ''
    }`;
  },
};
