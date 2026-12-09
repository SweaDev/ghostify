import { OVERLAY_ATTR } from 'feedgrab';

/** Nodes Ghostify and feedgrab add to the page; never the site's own. */
const OWN = `[data-ghostify],[data-ghostify-pins],[data-ghostify-grab],[${OVERLAY_ATTR}]`;

/**
 * Puts a top-level host at the document's origin, so its absolutely placed children scroll with
 * the page natively (no lag behind the scroll, unlike fixed boxes moved on scroll events).
 */
export function anchorHost(host: HTMLElement): void {
  host.setAttribute('style', 'position:absolute;top:0;left:0;width:0;height:0;');
}

/** A viewport point in the anchored host's own coordinates. */
export function toHost(host: Element, top: number, left: number): { top: number; left: number } {
  const o = host.getBoundingClientRect();
  return { top: top - o.top, left: left - o.left };
}

/** True when a site element (a sticky header, a menu) covers `el` at viewport point `x`, `y`. */
export function covered(doc: Document, el: Element, x: number, y: number): boolean {
  let hits: Element[] = [];
  try {
    hits = doc.elementsFromPoint?.(x, y) ?? [];
  } catch {}
  const hit = hits.find((e) => !e.closest(OWN));
  return !!hit && !el.contains(hit) && !hit.contains(el);
}
