import { type RefObject, useEffect, useRef } from 'react';

/**
 * What is open over a page (menus, popovers, dialogs), the topmost last. Escape closes only the
 * topmost one; Tab stays inside the topmost dialog.
 */
interface Layer {
  close(): void;
  /** Set for dialogs: focus stays inside this element. */
  trap?: RefObject<HTMLElement | null>;
}
const layers: Layer[] = [];

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), iframe, audio[controls], video[controls], [tabindex]:not([tabindex="-1"])';

const focusables = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.tabIndex >= 0 && (el.checkVisibility?.() ?? true),
  );

function keepFocusIn(root: HTMLElement, e: KeyboardEvent): void {
  const all = focusables(root);
  const active = document.activeElement;
  const inside = root.contains(active) && active !== root;
  const edge = e.shiftKey ? all[0] : all.at(-1);
  if (inside && active !== edge) return;
  if (!inside && active === root && !e.shiftKey) return;
  e.preventDefault();
  (e.shiftKey ? all.at(-1) : all[0])?.focus();
}

function onKey(e: KeyboardEvent): void {
  if (e.defaultPrevented || e.isComposing) return;
  if (e.key === 'Escape') {
    const top = layers.at(-1);
    if (!top) return;
    e.preventDefault();
    top.close();
  } else if (e.key === 'Tab') {
    const root = layers.findLast((l) => l.trap)?.trap?.current;
    if (root) keepFocusIn(root, e);
  }
}

function push(layer: Layer): () => void {
  if (!layers.length) window.addEventListener('keydown', onKey);
  layers.push(layer);
  return () => {
    layers.splice(layers.indexOf(layer), 1);
    if (!layers.length) window.removeEventListener('keydown', onKey);
  };
}

/** While `open`, this is a layer: Escape calls `close` when it is the topmost one. */
export function useLayer(
  open: boolean,
  close: () => void,
  trap?: RefObject<HTMLElement | null>,
): void {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (open) return push({ close: () => latest.current(), trap });
  }, [open, trap]);
}

/**
 * A menu or popover inside `ref`: while `open`, a press outside it or Escape calls `close`. Escape
 * also moves focus from the menu back to the button that opened it (its `aria-haspopup`).
 */
export function useDismiss(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  close: () => void,
): void {
  useLayer(open, () => {
    const opener = ref.current?.querySelector<HTMLElement>('[aria-haspopup]');
    if (ref.current?.contains(document.activeElement)) opener?.focus();
    close();
  });
  useEffect(() => {
    if (!open) return;
    const onPress = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onPress);
    return () => document.removeEventListener('pointerdown', onPress);
  }, [ref, open, close]);
}

/** Moves focus into an element when it opens and back to where it was when it closes. */
export function useFocusIn(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    if (!active) return;
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, [ref, active]);
}

/**
 * A modal dialog (`ref`, with `tabIndex={-1}`): it takes the focus and gives it back, keeps Tab
 * inside, and Escape closes it when nothing is open over it.
 */
export function useDialog(
  ref: RefObject<HTMLElement | null>,
  close: () => void,
  active = true,
): void {
  useFocusIn(ref, active);
  useLayer(active, close, ref);
}
