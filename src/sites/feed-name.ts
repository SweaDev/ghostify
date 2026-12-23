import type { Site } from './model';

/**
 * The page part of a feed's name: the path pattern in lowercase, with every run of other
 * characters as one `-`. The root page is `home`; a pattern of wildcards only is `all`.
 */
export function pageSlug(pathPattern: string): string {
  const slug = pathPattern
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
  return slug || (/[^/\s]/.test(pathPattern) ? 'all' : 'home');
}

/** The next automatic name on a page (`home-feed-1`): the lowest number not in `taken`. */
export function nextFeedName(pathPattern: string, taken: ReadonlySet<string>): string {
  const slug = pageSlug(pathPattern);
  let n = 1;
  while (taken.has(`${slug}-feed-${n}`)) n++;
  return `${slug}-feed-${n}`;
}

/**
 * Names the feeds of a site's pages that have no name or one an earlier feed has, in page order;
 * the same path's logged-out and logged-in views share its numbers, so names are unique on a site.
 */
export function nameFeeds<
  F extends { name?: string },
  P extends { pathPattern: string; feeds: F[] },
>(pages: P[]): P[] {
  const taken = new Set(pages.flatMap((p) => p.feeds.flatMap((f) => f.name?.trim() || [])));
  const used = new Set<string>();
  return pages.map((p) => ({
    ...p,
    feeds: p.feeds.map((f) => {
      const own = f.name?.trim();
      const name = own && !used.has(own) ? own : nextFeedName(p.pathPattern, taken);
      taken.add(name);
      used.add(name);
      return { ...f, name };
    }),
  }));
}

/** The site with every feed named (see `nameFeeds`). */
export function nameSite(site: Site): Site {
  const pages = nameFeeds(site.profiles.map((e) => e.profile));
  return {
    ...site,
    profiles: site.profiles.map((e, i) => ({ ...e, profile: pages[i] ?? e.profile })),
  };
}
