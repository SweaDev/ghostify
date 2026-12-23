import { storage } from 'wxt/utils/storage';
import { DEFAULT_SITES, LEGACY_DEVTO_INDICATOR } from './defaults';
import { nameSite } from './feed-name';
import { migrateLinks } from './links';
import { pageKey, type Site } from './model';

export const sitesItem = storage.defineItem<Site[]>('local:sites', { fallback: DEFAULT_SITES });

export const getSites = () => sitesItem.getValue();

const BUILTIN_FEEDS = new Map(
  DEFAULT_SITES.flatMap((s) => s.profiles.flatMap((e) => e.profile.feeds)).map((f) => [f.id, f]),
);

/**
 * Updates the selectors of built-in feeds to the shipped ones (sites change their markup), and
 * gives them the shipped content rules unless the user set their own.
 */
function refreshBuiltin(site: Site): Site {
  if (!site.builtin) return site;
  const profiles = site.profiles.map((e) => ({
    ...e,
    profile: {
      ...e.profile,
      feeds: e.profile.feeds.map((f) => {
        const d = BUILTIN_FEEDS.get(f.id);
        if (!d) return f;
        const content = f.content ?? d.content;
        return { ...f, container: d.container, item: d.item, ...(content && { content }) };
      }),
    },
  }));
  return addShippedPages(migrateIndicator({ ...site, profiles }));
}

/** Installs from before the built-in logged-in view get the shipped login indicator. */
function migrateIndicator(site: Site): Site {
  const d = DEFAULT_SITES.find((s) => s.id === site.id);
  if (!d || site.loginIndicator?.selector !== LEGACY_DEVTO_INDICATOR) return site;
  return { ...site, loginIndicator: d.loginIndicator };
}

/**
 * Adds shipped pages this install has not been given yet (all missing ones when it has no
 * record). Pages the user removed after getting them stay removed.
 */
function addShippedPages(site: Site): Site {
  const d = DEFAULT_SITES.find((s) => s.id === site.id);
  if (!d) return site;
  const given = new Set([...(site.shippedPages ?? []), ...site.profiles.map(pageKey)]);
  const added = d.profiles.filter((e) => !given.has(pageKey(e)));
  return {
    ...site,
    profiles: [...site.profiles, ...added],
    shippedPages: d.profiles.map(pageKey),
  };
}

/**
 * Adds built-in sites that are missing from storage, refreshes built-in feed selectors and names
 * feeds that have no name. Other user edits (enabled, rules, names, removed or picked pages) are
 * kept.
 */
export async function ensureDefaultSites(): Promise<void> {
  const stored = await storage.getItem<Site[]>('local:sites');
  const sites = (stored ?? [])
    .map((s) => ({ ...s, profiles: s.profiles.map(migrateLinks) }))
    .map(refreshBuiltin)
    .map(nameSite);
  const missing = DEFAULT_SITES.filter((d) => !sites.some((s) => s.id === d.id));
  const next = [...sites, ...missing];
  if (JSON.stringify(next) !== JSON.stringify(stored)) await sitesItem.setValue(next);
}

let writes: Promise<unknown> = Promise.resolve();
/** Runs site writes one after another, each on the sites as the previous one left them. */
function serial(write: (sites: Site[]) => Site[]): Promise<void> {
  const run = writes.then(async () => sitesItem.setValue(write(await getSites())));
  writes = run.catch(() => {});
  return run;
}

export const saveSite = (site: Site): Promise<void> =>
  serial((sites) => {
    const i = sites.findIndex((s) => s.id === site.id);
    return i === -1 ? [...sites, site] : sites.with(i, site);
  });

export const deleteSite = (id: string): Promise<void> =>
  serial((sites) => sites.filter((s) => s.id !== id || s.builtin));
