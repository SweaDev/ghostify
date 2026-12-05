import { AlarmClock, Bookmark, BookmarkCheck, Eye, ListPlus, Zap } from 'lucide-react';
import type { ComponentType } from 'react';
import type { TopAction } from '../store/actions';
import type { BuiltinState, GhostItem } from '../store/db';
import { GhostIcon } from './GhostIcon';
import { IconButton } from './ItemCard';

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  ghostify: GhostIcon,
  'bookmark-hide': BookmarkCheck,
  'bookmark-only': Bookmark,
  later: ListPlus,
  view: Eye,
  snooze: AlarmClock,
};

/** The built-in action an item's tab stands for, so its button isn't offered again. */
const CURRENT: Record<BuiltinState, string> = {
  ghost: 'ghostify',
  bookmark: 'bookmark-hide',
  later: 'later',
  snoozed: 'snooze',
  viewed: 'view',
};

/**
 * The action an item is in now: its pinned one, else the one of its tab; for a tab of the user's
 * own, the first of `actions` that adds to it.
 */
export const currentAction = (item: GhostItem, actions: TopAction[] = []): string | undefined =>
  item.pin ??
  CURRENT[item.state as BuiltinState] ??
  actions.find(
    (a) =>
      a.enabled && a.steps.some((s) => s.atomic === 'add-to-tab' && s.params?.tab === item.state),
  )?.id;

export const ActionIcon = ({ id, className }: { id: string; className?: string }) => {
  const Icon = ICONS[id] ?? Zap;
  return <Icon className={className} />;
};

/** One button per enabled top-level action, except the one the item is in (unless `all`). */
export function ActionMenu(props: {
  item: GhostItem;
  actions: TopAction[];
  onRun(item: GhostItem, action: TopAction): void;
  /** Offer the item's own action too (Inbox: Later sends it to the end of Later). */
  all?: boolean;
}) {
  const now = props.all ? undefined : currentAction(props.item, props.actions);
  return (
    <>
      {props.actions
        .filter((a) => a.enabled && a.id !== now)
        .map((a) => (
          <IconButton key={a.id} label={a.label} onClick={() => props.onRun(props.item, a)}>
            <ActionIcon id={a.id} className="size-4" />
          </IconButton>
        ))}
    </>
  );
}
