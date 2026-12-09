import type { GhostItem } from '../store/db';

/** One day of Queued: its local midnight, its heading and its items, the latest queued first. */
export interface QueueDay {
  day: number;
  label: string;
  items: GhostItem[];
}

const startOfDay = (ts: number) => new Date(ts).setHours(0, 0, 0, 0);
/** When an item was queued; items without a time count from when they last changed. */
const queuedTime = (i: GhostItem) => i.queuedAt ?? i.updatedAt;

/** "Today", "Yesterday", else the weekday and date (with the year when it isn't this year's). */
export function dayLabel(day: number, now = Date.now()): string {
  const today = startOfDay(now);
  if (day === today) return 'Today';
  if (day === startOfDay(today - 1)) return 'Yesterday';
  const d = new Date(day);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }),
  });
}

/**
 * Queued items by the day they were queued, the latest day first. Today is always there (it may be
 * empty); other days only when something was queued on them.
 */
export function queueDays(items: GhostItem[], now = Date.now()): QueueDay[] {
  const byDay = new Map<number, GhostItem[]>([[startOfDay(now), []]]);
  const sorted = [...items].sort((a, b) => queuedTime(b) - queuedTime(a));
  for (const i of sorted) {
    const day = startOfDay(queuedTime(i));
    byDay.set(day, [...(byDay.get(day) ?? []), i]);
  }
  return [...byDay]
    .sort(([a], [b]) => b - a)
    .map(([day, items]) => ({ day, label: dayLabel(day, now), items }));
}
