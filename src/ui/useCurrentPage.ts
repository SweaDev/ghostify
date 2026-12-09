import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { MAX_PAGE_BYTES } from '../feed/reader';
import type { Site } from '../sites/model';
import { findSite } from '../sites/picker';
import { db, type GhostItem } from '../store/db';
import { type OpenPage, readOpenPage, type TabInfo, tabPage } from './page-draft';
import { useSites } from './SitesSettings';

/** Serializes the open tab's DOM (runs in the page), or null when it is too large. */
function serialize(max: number): string | null {
  const html = document.documentElement.outerHTML;
  return html.length > max ? null : html;
}

/**
 * Fetches the open tab's URL again (runs in the page: same origin, the user's cookies), or null.
 * Firefox's content scripts fetch as the page through `content.fetch`.
 */
async function refetch(max: number, ms: number): Promise<string | null> {
  const page = (globalThis as { content?: { fetch: typeof fetch } }).content;
  const get = page ? page.fetch.bind(page) : fetch;
  try {
    const res = await get(location.href, {
      credentials: 'include',
      signal: AbortSignal.timeout(ms),
    });
    const html = res.ok ? await res.text() : '';
    return html && html.length <= max ? html : null;
  } catch {
    return null;
  }
}

/** How long the popup waits for a stale page to be fetched again. */
const REFETCH_MS = 8000;

async function inTab<A extends unknown[], R>(
  tabId: number,
  func: (...args: A) => R,
  args: A,
): Promise<Awaited<R> | undefined> {
  const [res] = await browser.scripting.executeScript({ target: { tabId }, func, args });
  return res?.result as Awaited<R> | undefined;
}

/**
 * Reads the active tab as an `OpenPage`; a tab that can't be read gives its title and URL only.
 * When a single-page app left the head of a page it moved on from (`stale`), the page is fetched
 * again and that is described.
 */
export async function loadOpenPage(
  tab: TabInfo & { id: number },
  site: Site | undefined,
): Promise<OpenPage> {
  let html: string | null | undefined;
  try {
    html = await inTab(tab.id, serialize, [MAX_PAGE_BYTES]);
  } catch {
    // Restricted pages (browser and store pages, some viewers) refuse scripts.
  }
  if (typeof html !== 'string' || !html) return tabPage(tab, site);
  let page: OpenPage;
  try {
    page = readOpenPage(html, tab, site);
  } catch (e) {
    console.warn('[ghostify] reading the page', e);
    return tabPage(tab, site);
  }
  if (!page.stale) return page;
  const fresh = await inTab(tab.id, refetch, [MAX_PAGE_BYTES, REFETCH_MS]).catch(() => null);
  if (!fresh) return page;
  try {
    return readOpenPage(html, tab, site, fresh);
  } catch {
    return page;
  }
}

/** The active web tab: its page (`undefined` while reading, `null` for no web tab) and stored item. */
export function useCurrentPage(): {
  page: OpenPage | null | undefined;
  item: GhostItem | undefined;
  favIconUrl?: string;
} {
  const sites = useSites();
  const [page, setPage] = useState<OpenPage | null>();
  const [favIconUrl, setFavIconUrl] = useState<string>();
  useEffect(() => {
    if (!sites) return;
    let live = true;
    void browser.tabs
      .query({ active: true, currentWindow: true })
      .then(async ([t]) => {
        const url = t?.url;
        if (t?.id === undefined || !url || !/^https?:/.test(url)) {
          if (live) setPage(null);
          return;
        }
        if (live) setFavIconUrl(t.favIconUrl);
        const p = await loadOpenPage(
          { id: t.id, url, title: t.title },
          findSite(sites, new URL(url).hostname),
        );
        if (live) setPage(p);
      })
      .catch((e) => {
        // Never leave the page card loading.
        console.warn('[ghostify] reading the tab', e);
        if (live) setPage(null);
      });
    return () => {
      live = false;
    };
  }, [sites]);
  const keys = page?.keys ?? [];
  const item = useLiveQuery(
    async () => (keys.length ? (await db.items.bulkGet(keys)).find((i) => i) : undefined),
    [keys.join('\n')],
  );
  return { page, item, favIconUrl };
}
