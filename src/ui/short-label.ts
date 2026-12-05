/** How many characters of a name a popup slot (a page button or a tab) shows. */
export const MAX_SLOT_LABEL = 10;

/**
 * A name cut to fit a popup slot: at most `max` characters, the last an ellipsis. `title` holds the
 * full name when it was cut, for the slot's tooltip.
 */
export function shortLabel(label: string, max = MAX_SLOT_LABEL): { text: string; title?: string } {
  const chars = [...label];
  if (chars.length <= max) return { text: label };
  return {
    text: `${chars
      .slice(0, max - 1)
      .join('')
      .trimEnd()}…`,
    title: label,
  };
}
