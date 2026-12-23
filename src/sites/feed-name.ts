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
 * Names the feeds of a site's pages that have no name, in page order; the same path's logged-out
 * and logged-in views share its numbers, so a name is unique on the site.
 */
export function nameFeeds<
  F extends { name?: string },
  P extends { pathPattern: string; feeds: F[] },
>(pages: P[]): P[] {
  const taken = new Set(pages.flatMap((p) => p.feeds.flatMap((f) => f.name ?? [])));
  return pages.map((p) => ({
    ...p,
    feeds: p.feeds.map((f) => {
      if (f.name) return f;
      const name = nextFeedName(p.pathPattern, taken);
      taken.add(name);
      return { ...f, name };
    }),
  }));
}
