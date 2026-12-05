import { AlarmClock, Bookmark, Clock, Eye, Folder, Inbox } from 'lucide-react';
import type { ComponentType } from 'react';
import { GhostIcon } from './GhostIcon';

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  inbox: Inbox,
  bookmark: Bookmark,
  ghost: GhostIcon,
  later: Clock,
  snoozed: AlarmClock,
  viewed: Eye,
};

/** A tab's icon; a tab of the user's own is a folder. */
export const tabIcon = (id: string): ComponentType<{ className?: string }> => ICONS[id] ?? Folder;
