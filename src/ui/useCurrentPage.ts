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

/** Reads the active tab as an `OpenPage`; a tab that can't be read gives its title and URL only. */
export async function loadOpenPage(
  tab: TabInfo & { id: number },
  site: Site | undefined,
): Promise<OpenPage> {
  try {
    const [res] = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      func: serialize,
      args: [MAX_PAGE_BYTES],
    });
    const html = res?.result;
    if (typeof html === 'string' && html) return readOpenPage(html, tab, site);
  } catch {
    // Restricted pages (browser and store pages, some viewers) refuse scripts.
  }
  return tabPage(tab, site);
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
    void browser.tabs.query({ active: true, currentWindow: true }).then(async ([t]) => {
      const url = t?.url;
      if (t?.id === undefined || !url || !/^https?:/.test(url)) {
        if (live) setPage(null);
        return;
      }
      setFavIconUrl(t.favIconUrl);
      const p = await loadOpenPage(
        { id: t.id, url, title: t.title },
        findSite(sites, new URL(url).hostname),
      );
      if (live) setPage(p);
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
