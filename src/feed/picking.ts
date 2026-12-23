const PICKING_EVENT = 'ghostify:picking';
/**
 * The picking state lives in the content scripts' own world (they share one per frame), where the
 * page can't reach; the DOM event only says "look again", so a page firing it changes nothing.
 */
const PICKING = Symbol.for('ghostify.picking');
const pickingDocs = (): WeakSet<Document> => {
  const g = globalThis as { [PICKING]?: WeakSet<Document> };
  g[PICKING] ??= new WeakSet();
  return g[PICKING];
};

/**
 * Tells the page's feed runtime (another content script on the same document) that the
 * picker started or stopped, so it shows or hides ghostified items.
 */
export function setPicking(doc: Document, active: boolean): void {
  if (active) pickingDocs().add(doc);
  else pickingDocs().delete(doc);
  doc.dispatchEvent(new CustomEvent(PICKING_EVENT));
}

export const isPicking = (doc: Document) => pickingDocs().has(doc);

/** Calls `cb` with the picking state whenever it changes; returns an unsubscribe. */
export function onPicking(doc: Document, cb: (active: boolean) => void): () => void {
  let last = isPicking(doc);
  const listener = () => {
    const now = isPicking(doc);
    if (now === last) return;
    last = now;
    cb(now);
  };
  doc.addEventListener(PICKING_EVENT, listener);
  return () => doc.removeEventListener(PICKING_EVENT, listener);
}
