import { detectView, type Site } from '../sites/model';

/** Watches the login indicator (at most every 300 ms) and reports a view change once. */
export function watchView(doc: Document, site: Site, onChange: () => void): () => void {
  const initial = detectView(site, doc);
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Throttled, not debounced: on pages that mutate all the time a debounce would never fire.
  const mo = new MutationObserver(() => {
    if (timer) return;
    timer = setTimeout(() => {
      timer = undefined;
      if (detectView(site, doc) === initial) return;
      mo.disconnect();
      onChange();
    }, 300);
  });
  mo.observe(doc.documentElement, { subtree: true, childList: true, attributes: true });
  return () => {
    clearTimeout(timer);
    mo.disconnect();
  };
}
