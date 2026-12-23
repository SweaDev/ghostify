/**
 * A feed's key in the settings a feed can have of its own. It is by name, which is unique on the
 * site: feeds of several pages with the same selectors share an id.
 */
export const feedKey = (siteId: string, feedName: string) => `${siteId}|${feedName}`;

/** The entries of `map` (by `feedKey`) that are a site's, by feed name. */
export function ofFeeds<T>(map: Record<string, T>, siteId: string): Record<string, T> {
  const prefix = feedKey(siteId, '');
  return Object.fromEntries(
    Object.entries(map)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, v]) => [key.slice(prefix.length), v]),
  );
}

/** One setting for all sites, and its copies of the sites and feeds that have their own. */
export interface Scoped<T> {
  all: T;
  sites: Record<string, T>;
  /** By `feedKey`. */
  feeds: Record<string, T>;
}

/** The setting on a feed: its own, else its site's, else the one for all sites. */
export const resolveScoped = <T>(s: Scoped<T>, siteId?: string, feedName?: string): T =>
  (siteId && feedName ? s.feeds[feedKey(siteId, feedName)] : undefined) ??
  (siteId ? s.sites[siteId] : undefined) ??
  s.all;
