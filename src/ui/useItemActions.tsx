import { ExternalLink, Undo2 } from 'lucide-react';
import { sendMessage } from '../messaging';
import type { TopAction } from '../store/actions';
import type { GhostItem } from '../store/db';
import { rescue, restore, setState, snapshot, unghost } from '../store/items';
import { ActionMenu } from './ActionMenu';
import { timeAgo } from './format';
import { IconButton } from './ItemCard';
import { openUrl } from './open';
import { SnoozeMenu } from './SnoozeMenu';
import type { useToast } from './Toast';

/**
 * A card's actions, each with an Undo toast, shared by the Ghostify page and the popup: unghost,
 * run a top-level action, snooze, "Not this" for auto-ghostified items, open the original.
 */
export function useItemActions(toast: ReturnType<typeof useToast>, topActions: TopAction[]) {
  const remove = async (item: GhostItem) => {
    const snap = await snapshot(item.key);
    await unghost(item.key);
    if (snap)
      toast.show('Unghostified. It shows on the site again.', {
        label: 'Undo',
        run: () => void restore(snap),
      });
  };
  const run = async (item: GhostItem, action: TopAction) => {
    try {
      const r = await sendMessage('runAction', { key: item.key, actionId: action.id });
      toast.show(r.item ? `${action.label}: done` : `${action.label}: removed`, {
        label: 'Undo',
        run: () => void sendMessage('undoAction', { key: item.key }),
      });
    } catch (e) {
      toast.show(`${action.label} failed: ${(e as Error).message}`);
    }
  };
  /** The card's action buttons; `all` offers the item's own action too (Inbox). */
  const actions = (item: GhostItem, all = false) => (
    <>
      {item.auto && (
        <IconButton label="Not this (keep it on the site)" onClick={() => void rescue(item.key)}>
          <Undo2 className="size-4" />
        </IconButton>
      )}
      <ActionMenu item={item} actions={topActions} all={all} onRun={(i, a) => void run(i, a)} />
      <SnoozeMenu onSnooze={(until) => void setState(item.key, 'snoozed', until)} />
      {item.url && (
        <IconButton label="Open original" onClick={() => openUrl(item.url as string, 'tab')}>
          <ExternalLink className="size-4" />
        </IconButton>
      )}
    </>
  );
  /** The card's extra line: when a snooze ends, an auto rule, or a bookmark's visibility. */
  const note = (i: GhostItem, now = Date.now()) =>
    i.state === 'snoozed' && i.snoozeUntil
      ? `Shows again ${timeAgo(i.snoozeUntil, now)}`
      : i.auto
        ? `Auto-ghostified: ${i.auto.criteria}`
        : i.state === 'bookmark'
          ? i.pin
            ? 'Shown on the site'
            : 'Hidden on the site'
          : null;
  return { remove, run, actions, note };
}
