import type { GhostItem } from '@/src/store/db';
import { dayLabel, queueDays } from '@/src/ui/queue-days';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const item = (key: string, queuedAt?: number, updatedAt = 0) =>
  ({ key, state: 'queued', queuedAt, updatedAt }) as GhostItem;
const NOW = at(2026, 12, 9, 15);

describe('dayLabel', () => {
  it('says Today and Yesterday, else the date, with the year only when it is another', () => {
    const day = (ts: number) => new Date(ts).setHours(0, 0, 0, 0);
    expect(dayLabel(day(NOW), NOW)).toBe('Today');
    expect(dayLabel(day(at(2026, 12, 8)), NOW)).toBe('Yesterday');
    expect(dayLabel(day(at(2026, 12, 1)), NOW)).toBe('Tue, Dec 1');
    expect(dayLabel(day(at(2025, 12, 31)), NOW)).toBe('Wed, Dec 31, 2025');
  });
});

describe('queueDays', () => {
  it('always has Today, empty when nothing was queued today', () => {
    expect(queueDays([], NOW)).toEqual([
      { day: new Date(NOW).setHours(0, 0, 0, 0), label: 'Today', items: [] },
    ]);
    const days = queueDays([item('a', at(2026, 12, 7))], NOW);
    expect(days.map((d) => [d.label, d.items.length])).toEqual([
      ['Today', 0],
      ['Mon, Dec 7', 1],
    ]);
  });

  it('groups by local day, the latest day and item first; no time counts from the last change', () => {
    const days = queueDays(
      [
        item('early', at(2026, 12, 9, 0)),
        item('old', at(2026, 11, 30, 23)),
        item('late', at(2026, 12, 9, 14)),
        item('changed', undefined, at(2026, 12, 8, 9)),
        item('night', at(2026, 12, 8, 23)),
      ],
      NOW,
    );
    expect(days.map((d) => [d.label, d.items.map((i) => i.key)])).toEqual([
      ['Today', ['late', 'early']],
      ['Yesterday', ['night', 'changed']],
      ['Mon, Nov 30', ['old']],
    ]);
  });
});
