/**
 * Tray and pin labels show only for one button at a time: while it is hovered, or once it is
 * selected by a tap. A press on a button whose label isn't showing (a touch, where nothing hovers)
 * only reveals the label and selects the button; the next press runs it. Keyboard focus shows
 * the label too, and Enter or Space runs the button directly.
 */
export interface LabelReveal {
  /** Wires a label slot and its button. */
  add(slot: HTMLElement, btn: HTMLElement): void;
  /** True when this click on `btn` only revealed its label; call it first in the click handler. */
  swallow(btn: HTMLElement): boolean;
  /** Hides the label and clears the selection. */
  reset(): void;
}

/** `enabled` false (labels off): no label to reveal, so every press runs its button. */
export function labelReveal(enabled: boolean): LabelReveal {
  let active: HTMLElement | undefined;
  let swallowed: HTMLElement | undefined;
  const set = (slot: HTMLElement | undefined, selected = false) => {
    if (active !== slot) {
      active?.classList.remove('show', 'sel');
      active = slot;
    }
    slot?.classList.add('show');
    if (selected) slot?.classList.add('sel');
  };
  return {
    add(slot, btn) {
      if (!enabled) return;
      slot.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'touch') set(slot);
      });
      slot.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'touch' && active === slot && !slot.classList.contains('sel'))
          set(undefined);
      });
      btn.addEventListener('focus', () => {
        if (focusVisible(btn)) set(slot);
      });
      btn.addEventListener('blur', () => {
        if (active === slot && !slot.classList.contains('sel')) set(undefined);
      });
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        swallowed = active === slot ? undefined : btn;
        set(slot, true);
      });
    },
    swallow(btn) {
      const hit = swallowed === btn;
      swallowed = undefined;
      return hit;
    },
    reset() {
      swallowed = undefined;
      set(undefined);
    },
  };
}

/** Focus from the keyboard (not a click); engines without `:focus-visible` count none. */
export function focusVisible(el: Element) {
  try {
    return el.matches(':focus-visible');
  } catch {
    return false;
  }
}
