import { DEFAULT_SITES } from '@/src/sites/defaults';
import { nameFeeds, nextFeedName, pageSlug } from '@/src/sites/feed-name';

describe('feed names', () => {
  it('make a slug of the page', () => {
    expect(pageSlug('/')).toBe('home');
    expect(pageSlug('')).toBe('home');
    expect(pageSlug('/explore')).toBe('explore');
    expect(pageSlug('/r/:sub/New Posts/')).toBe('r-sub-new-posts');
    expect(pageSlug('/t/*')).toBe('t');
    expect(pageSlug('/*')).toBe('all');
    expect(pageSlug('/Actualités')).toBe('actualites');
    expect(pageSlug('/新着')).toBe('新着');
  });

  it('take the lowest free number of the page', () => {
    expect(nextFeedName('/', new Set())).toBe('home-feed-1');
    expect(nextFeedName('/', new Set(['home-feed-1', 'explore-feed-2']))).toBe('home-feed-2');
    expect(nextFeedName('/explore', new Set(['explore-feed-1']))).toBe('explore-feed-2');
    expect(nextFeedName('/', new Set(['home-feed-2']))).toBe('home-feed-1');
  });

  it('number a page across its views and leave the names that are there', () => {
    type F = { id: string; name?: string };
    const page = (pathPattern: string, ...feeds: F[]) => ({ pathPattern, feeds });
    const named = nameFeeds([
      page('/', { id: 'a' }, { id: 'b', name: 'Main' }),
      page('/explore', { id: 'c' }, { id: 'd' }),
      page('/', { id: 'e' }, { id: 'f', name: 'home-feed-2' }, { id: 'g' }),
    ]);
    expect(named.map((p) => p.feeds.map((f) => f.name))).toEqual([
      ['home-feed-1', 'Main'],
      ['explore-feed-1', 'explore-feed-2'],
      ['home-feed-3', 'home-feed-2', 'home-feed-4'],
    ]);
    expect(nameFeeds(named)).toEqual(named);
  });

  it('give a feed whose name is taken or blank the next automatic one', () => {
    const named = nameFeeds([
      { pathPattern: '/', feeds: [{ name: 'Main' }, { name: ' ' }] },
      { pathPattern: '/top/*', feeds: [{ name: 'Main' }, { name: ' Side ' }] },
    ]);
    expect(named.map((p) => p.feeds.map((f) => f.name))).toEqual([
      ['Main', 'home-feed-1'],
      ['top-feed-1', 'Side'],
    ]);
  });

  it('are shipped with the built-in sites, one per page and feed', () => {
    const names = DEFAULT_SITES.flatMap((s) =>
      s.profiles.map((e) => [e.view, e.profile.pathPattern, ...e.profile.feeds.map((f) => f.name)]),
    );
    expect(names).toContainEqual(['loggedOut', '/', 'home-feed-1', 'home-feed-2']);
    expect(names).toContainEqual(['loggedIn', '/', 'home-feed-3']);
    expect(names).toContainEqual(['loggedIn', '/following/latest', 'following-latest-feed-1']);
    const all = names.flatMap((n) => n.slice(2));
    expect(new Set(all).size).toBe(all.length);
  });
});
