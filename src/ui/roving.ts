import type { KeyboardEvent } from 'react';

/**
 * Moves focus between `items` (tabs, menu items): one back or on with the arrow keys given, wrapping
 * at the ends, or to the first and last with Home and End. Does nothing when none has the focus,
 * unless `anywhere`.
 */
export function moveFocus(
  e: KeyboardEvent,
  items: HTMLElement[],
  [back, on]: [back: string, on: string],
  anywhere = false,
): void {
  const i = items.indexOf(document.activeElement as HTMLElement);
  if (i < 0 && !anywhere) return;
  const n = items.length;
  const to = { [on]: (i + 1) % n, [back]: (Math.max(i, 0) - 1 + n) % n, Home: 0, End: n - 1 }[
    e.key
  ];
  if (to === undefined) return;
  e.preventDefault();
  items[to]?.focus();
}
