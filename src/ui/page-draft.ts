import { canonicalUrl, type FeedContentType, permalinkId } from 'feedgrab';
import { describePageItem } from 'feedgrab/page';
import { extractItem } from '../feed/extract';
import { parseDocument, type Readable, readable } from '../feed/reader';
import { detectView, type Site } from '../sites/model';
import type { GhostDraft, PageRole } from '../store/db';
import { itemKey } from '../store/items';

/** The open tab as the popup's page card keeps it. */
export interface OpenPage {
  draft: GhostDraft;
  /** Keys a stored item of this page may have; the first is the page's own. */
  keys: string[];
  role: PageRole;
  /** For a feed page: what its feed holds. */
  feedType?: FeedContentType;
  /** The page's readable article (sanitized), read only when asked ("Offline copy"). */
  article(): Readable | undefined;
}

/** A tab, as `tabs.query` gives it. */
export interface TabInfo {
  url: string;
  title?: string;
}

const hostOf = (url: string) => new URL(url).hostname;

/** The URL without the site's ignored (analytics) query parameters. */
const cleanUrl = (url: string, site?: Site) =>
  canonicalUrl(url, url, undefined, site?.ignoreParams) ?? url;

/**
 * The open page from its serialized HTML: feedgrab says what it is for the site's profiles and which
 * ids its feeds give it; the draft is made like a feed item's (`extractItem`), so both look alike.
 */
export function readOpenPage(html: string, tab: TabInfo, site?: Site): OpenPage {
  const doc = parseDocument(html, tab.url);
  const page = describePageItem(doc, tab.url, {
    profiles: site?.profiles.map((e) => e.profile),
    ignoreParams: site?.ignoreParams,
  });
  const host = hostOf(tab.url);
  const c = page.content;
  const url = cleanUrl(page.url, site);
  const item = extractItem(
    { id: page.id, permalink: url, text: () => c.text ?? '', content: () => c },
    {
      host,
      siteId: site?.id ?? '',
      view: (site && detectView(site, doc)) ?? 'any',
      baseUrl: url,
    },
  );
  const draft: GhostDraft = {
    ...item,
    title: !c.title && tab.title ? tab.title : item.title,
    page: page.role,
    ...(c.siteName && { siteName: c.siteName }),
  };
  // In-feed HTML is a feed item's; a page's article is its offline copy.
  delete draft.html;
  let article: Readable | undefined | null = null;
  return {
    draft,
    keys: page.ids.map((id) => itemKey(host, id)),
    role: page.role,
    ...(page.feed && { feedType: page.feed.type }),
    article: () => {
      if (article === null) article = readable(doc, c);
      return article;
    },
  };
}

/** A tab that can't be read (a store page, a PDF viewer): its title and URL only. */
export function tabPage(tab: TabInfo, site?: Site): OpenPage {
  const host = hostOf(tab.url);
  const url = cleanUrl(tab.url, site);
  const id = permalinkId(url);
  return {
    draft: {
      id,
      host,
      siteId: site?.id ?? '',
      view: 'any',
      title: tab.title || host,
      excerpt: '',
      url,
      page: 'page',
    },
    keys: [itemKey(host, id)],
    role: 'page',
    article: () => undefined,
  };
}
