import type { UpgradeNotice } from '../upgrades/notice';

const CSS = `
:host { all: initial; }
.card {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483646; box-sizing: border-box;
  width: min(360px, calc(100vw - 40px)); padding: 16px; border-radius: 16px;
  font: 14px/1.5 system-ui, sans-serif; color: #27272a; background: #fff;
  border: 1px solid #e4e4e7; box-shadow: 0 12px 32px rgb(0 0 0 / .22);
}
h2 { margin: 0 0 4px; font-size: 15px; }
p { margin: 0 0 12px; color: #52525b; }
.row { display: flex; gap: 8px; justify-content: flex-end; }
button {
  font: 600 13px/1 system-ui, sans-serif; padding: 9px 12px; border-radius: 10px; cursor: pointer;
  border: 1px solid #e4e4e7; background: #fff; color: #3f3f46;
}
button:focus-visible { outline: 2px solid #7c5cff; outline-offset: 2px; }
.go { border-color: #7c5cff; background: #7c5cff; color: #fff; }
@media (prefers-color-scheme: dark) {
  .card { color: #f4f4f5; background: #18181b; border-color: #3f3f46; }
  p { color: #a1a1aa; }
  button { background: #27272a; border-color: #3f3f46; color: #e4e4e7; }
  .go { background: #7c5cff; border-color: #7c5cff; color: #fff; }
}`;

export interface NoticeApi {
  /** The upgrade to tell about (once in total), or null. */
  claim(): Promise<UpgradeNotice | null>;
  /** Opens Settings at the upgrades. */
  open(): Promise<unknown>;
}

/** Draws the notice in its own shadow root; it stays until the user answers it or leaves. */
export function showNotice(doc: Document, notice: UpgradeNotice, open: () => void): () => void {
  const host = doc.createElement('div');
  host.setAttribute('data-ghostify-notice', '');
  const root = host.attachShadow({ mode: 'open' });
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => {
    const e = doc.createElement(tag);
    e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const close = () => host.remove();
  const button = (text: string, cls: string, run: () => void) => {
    const b = el('button', text, cls);
    b.type = 'button';
    b.addEventListener('click', () => {
      close();
      run();
    });
    return b;
  };
  const card = el('section', '', 'card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Ghostify was updated');
  const row = el('div', '', 'row');
  row.append(
    button('Dismiss', '', () => {}),
    button('See upgrade options', 'go', open),
  );
  card.append(
    el('h2', `Ghostify ${notice.version} is here`),
    el(
      'p',
      `It has an optional upgrade for your saved posts: ${notice.title.toLowerCase()}. Everything keeps working without it.`,
    ),
    row,
  );
  root.append(el('style', CSS), card);
  doc.documentElement.append(host);
  return close;
}

/**
 * Tells the user once, on the first active site they look at, that this version has an upgrade for
 * their library. A page in a background tab waits until it is shown. Returns a way to stop.
 */
export function watchUpgradeNotice(doc: Document, api: NoticeApi, warn: (e: unknown) => void) {
  let close: (() => void) | undefined;
  let stopped = false;
  const ask = () => {
    if (doc.visibilityState !== 'visible') return;
    doc.removeEventListener('visibilitychange', ask);
    api
      .claim()
      .then((n) => {
        if (n && !stopped) close = showNotice(doc, n, () => void api.open().catch(warn));
      })
      .catch(warn);
  };
  doc.addEventListener('visibilitychange', ask);
  ask();
  return () => {
    stopped = true;
    doc.removeEventListener('visibilitychange', ask);
    close?.();
  };
}
