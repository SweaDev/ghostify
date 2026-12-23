import type { FeedDescriptor, UnifiedFeed } from 'feedgrab';
import { hasRequired, offStructure } from '../sites/structure';

/** Time after which a feed whose items all lack its structure gets a warning. */
export const STRUCTURE_CHECK_MS = 4000;
/** Items a feed must show before it can be said to match none. */
const STRUCTURE_MIN_ITEMS = 3;

/**
 * Calls `onLost` once when a feed shows posts but none has every part saved for it: a site redesign
 * can do that, and without the parts no post gets the button.
 */
export function watchStructure(
  feed: UnifiedFeed,
  feeds: FeedDescriptor[],
  onLost: () => void,
): () => void {
  const shaped = feeds.filter((f) => hasRequired(f.structure)).map((f) => f.id);
  if (!shaped.length) return () => {};
  const timer = setTimeout(() => {
    const lost = shaped.some((id) => {
      const items = feed.items().filter((i) => i.feedId === id && i.connected);
      return items.length >= STRUCTURE_MIN_ITEMS && items.every(offStructure);
    });
    if (lost) onLost();
  }, STRUCTURE_CHECK_MS);
  return () => clearTimeout(timer);
}
