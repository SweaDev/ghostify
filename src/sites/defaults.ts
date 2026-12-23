import { CURRENT_PROFILE_VERSION, type FeedDescriptor, type SiteProfile } from 'feedgrab';
import { nameSite } from './feed-name';
import { pageKey, type Site } from './model';

/** dev.to posts: the author link has a site-specific class feedgrab's heuristics can't know. */
const DEVTO_CONTENT: FeedDescriptor['content'] = {
  type: 'post',
  fields: { author: { selector: { type: 'css', value: '.crayons-story__secondary' } } },
};

const DEVTO_FEEDS: FeedDescriptor[] = [
  {
    id: 'devto-stories',
    container: { type: 'css', value: '#substories' },
    // Infinite scroll appends each page as a `div.paged-stories` inside the previous one,
    // so pages nest arbitrarily deep (first page: `div.crayons-story`, later: `article`).
    item: { type: 'css', value: ':scope .crayons-story' },
    exclude: [],
    include: [],
    source: 'manual',
    confidence: 1,
    confirmed: true,
    content: DEVTO_CONTENT,
  },
  {
    id: 'devto-featured',
    container: { type: 'css', value: '#main-content' },
    item: { type: 'css', value: ':scope > .crayons-story--featured' },
    exclude: [],
    include: [],
    source: 'manual',
    confidence: 1,
    confirmed: true,
    content: DEVTO_CONTENT,
  },
];

const DEVTO_LOGGED_IN_FEEDS: FeedDescriptor[] = [
  {
    id: 'devto-stories-logged-in',
    // Same nested `div.paged-stories` infinite scroll as the logged-out feed.
    container: {
      type: 'css',
      value: '#rendered-article-feed, #rendered-article-feed .paged-stories',
    },
    item: { type: 'css', value: ':scope > article' },
    exclude: [],
    include: [],
    source: 'manual',
    confidence: 1,
    confirmed: true,
    content: DEVTO_CONTENT,
  },
];

const devtoProfile = (pathPattern: string, feeds: FeedDescriptor[]): SiteProfile => ({
  version: CURRENT_PROFILE_VERSION,
  hostname: 'dev.to',
  pathPattern,
  feeds,
});

const DEVTO_PATHS = ['/', '/latest', '/top/*'];

/** The logged-in home has more tabs; all render the same `#rendered-article-feed`. */
const DEVTO_LOGGED_IN_PATHS = [
  '/',
  '/discover',
  '/following',
  '/following/latest',
  '/curated',
  '/latest',
  '/latest_less_filtered',
  '/top/*',
];

const DEVTO_PROFILES: Site['profiles'] = [
  ...DEVTO_PATHS.map((p) => ({
    view: 'loggedOut' as const,
    profile: devtoProfile(p, DEVTO_FEEDS),
  })),
  ...DEVTO_LOGGED_IN_PATHS.map((p) => ({
    view: 'loggedIn' as const,
    profile: devtoProfile(p, DEVTO_LOGGED_IN_FEEDS),
  })),
];

/** Login indicator shipped before the logged-in feed; stored copies are migrated. */
export const LEGACY_DEVTO_INDICATOR = 'body[data-user-status="logged-in"]';

/** dev.to home feeds (Relevant, Latest, Top, and the logged-in tabs) for both views. */
export const DEVTO_SITE: Site = nameSite({
  id: 'devto',
  hostname: 'dev.to',
  label: 'DEV Community',
  enabled: true,
  builtin: true,
  loginIndicator: { selector: '#nav-profile-image', whenPresent: 'loggedIn' },
  profiles: DEVTO_PROFILES,
  rules: [],
  shippedPages: DEVTO_PROFILES.map(pageKey),
});

export const DEFAULT_SITES: Site[] = [DEVTO_SITE];
