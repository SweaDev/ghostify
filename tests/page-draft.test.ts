// @vitest-environment jsdom
import { checkDescriptor, type FeedDescriptor } from 'feedgrab';
import { extractItem } from '@/src/feed/extract';
import type { Site } from '@/src/sites/model';
import { itemKey } from '@/src/store/items';
import { readOpenPage, tabPage } from '@/src/ui/page-draft';

const feed: FeedDescriptor = {
  id: 'posts',
  container: { type: 'css', value: 'ul.feed' },
  item: { type: 'css', value: ':scope > li.post' },
  exclude: [],
  include: [],
  source: 'manual',
  confidence: 1,
  confirmed: true,
  permalinkIgnore: ['ref'],
};

const site: Site = {
  id: 'blog',
  hostname: 'blog.test',
  label: 'Blog',
  enabled: true,
  builtin: false,
  loginIndicator: { selector: 'a.logout', whenPresent: 'loggedIn' },
  profiles: [
    {
      view: 'any',
      profile: { version: 1, hostname: 'blog.test', pathPattern: '/', feeds: [feed] },
    },
  ],
  rules: [],
  ignoreParams: ['utm_source'],
};

const POST = 'https://blog.test/p/canoe?ref=home&utm_source=x';
const BODY =
  'Three winters of steam-bending cedar strips over a strongback, and the hull finally floats.';

const feedHtml = `<html><head><title>Blog</title></head><body><ul class="feed">
<li class="post"><a href="${POST}"><h2>Building a cedar canoe</h2></a><p>${BODY}</p></li>
<li class="post"><a href="https://blog.test/p/kayak"><h2>A skin-on-frame kayak</h2></a><p>${BODY} Again.</p></li>
</ul></body></html>`;

const itemHtml = `<html><head><title>Building a cedar canoe · The Workshop</title>
<meta property="og:type" content="article"><meta property="og:title" content="Building a cedar canoe">
<meta property="og:site_name" content="The Workshop"><meta property="og:description" content="${BODY}">
</head><body><a class="logout" href="/out">Log out</a><article><h1>Building a cedar canoe</h1>
<p>${BODY}</p><p>${BODY}</p><p>${BODY}</p></article></body></html>`;

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

describe('readOpenPage', () => {
  it('gives an item page the key and fields its feed item has', () => {
    const [fi] = checkDescriptor(parse(feedHtml), feed, { baseUrl: 'https://blog.test/' }).items;
    if (!fi) throw new Error('no item');
    const fromFeed = extractItem(fi, {
      host: 'blog.test',
      siteId: 'blog',
      view: 'any',
      baseUrl: 'https://blog.test/',
    });
    const p = readOpenPage(itemHtml, { url: POST, title: 'Tab' }, site);
    expect(p.role).toBe('item');
    expect(p.keys).toContain(itemKey('blog.test', fi.id));
    expect(p.draft).toMatchObject({
      host: 'blog.test',
      siteId: 'blog',
      view: 'loggedIn',
      title: fromFeed.title,
      url: fromFeed.url,
      page: 'item',
      siteName: 'The Workshop',
    });
    expect(p.draft.html).toBeUndefined();
    expect(p.article()?.text).toContain('steam-bending');
  });

  it('tells a feed page by its site profile and keeps it as a page', () => {
    const p = readOpenPage(feedHtml, { url: 'https://blog.test/' }, site);
    expect(p.role).toBe('feed');
    expect(p.draft.page).toBe('feed');
    expect(p.keys[0]).toBe(itemKey('blog.test', p.draft.id));
  });

  it('recognizes the feed on the www. host of a bare-host site', () => {
    const html = feedHtml.replaceAll('https://blog.test/', 'https://www.blog.test/');
    const p = readOpenPage(html, { url: 'https://www.blog.test/' }, site);
    expect(p.role).toBe('feed');
    expect(p.keys[0]).toBe(itemKey('www.blog.test', p.draft.id));
  });

  it('reads any page without a site, falling back to the tab title', () => {
    const p = readOpenPage('<html><body><p>Hi</p></body></html>', {
      url: 'https://else.test/a',
      title: 'Else',
    });
    expect(p.role).toBe('page');
    expect(p.draft).toMatchObject({ siteId: '', view: 'any', title: 'Else', page: 'page' });
    expect(p.keys).toEqual([itemKey('else.test', p.draft.id)]);
  });
});

describe('readOpenPage on a stale head', () => {
  const SECOND = 'https://blog.test/p/second';
  /** The open page after in-app navigation: its head still describes the first post. */
  const staleHtml = `<html><head><title>Second post · Blog</title>
<link rel="canonical" href="https://blog.test/p/first"><meta property="og:type" content="article">
<meta property="og:title" content="First post"><meta property="og:image" content="https://blog.test/first.jpg">
</head><body><article><h1>Second post</h1><p>${BODY}</p><p>${BODY}</p></article></body></html>`;
  const freshHtml = `<html><head><title>Second post · Blog</title>
<link rel="canonical" href="${SECOND}"><meta property="og:type" content="article">
<meta property="og:title" content="Second post"><meta property="og:image" content="https://blog.test/second.jpg">
</head><body><p>App shell</p></body></html>`;

  it('reads only the URL, title and body of a stale page, and says so', () => {
    const p = readOpenPage(staleHtml, { url: SECOND }, site);
    expect(p.stale).toBe(true);
    expect(p.draft).toMatchObject({ title: 'Second post · Blog', url: SECOND });
    expect(p.draft.image).toBeUndefined();
  });

  it('describes the page fetched again, with the article of the open one', () => {
    const p = readOpenPage(staleHtml, { url: SECOND }, site, freshHtml);
    expect(p.stale).toBeUndefined();
    expect(p.role).toBe('item');
    expect(p.draft).toMatchObject({ title: 'Second post', url: SECOND, page: 'item' });
    expect(p.draft.image).toBe('https://blog.test/second.jpg');
    expect(p.article()?.text).toContain('steam-bending');
  });

  it('keeps the feed the open page shows', () => {
    const staleFeed = feedHtml.replace(
      '<title>Blog</title>',
      '<title>Blog home</title><link rel="canonical" href="https://blog.test/p/first"><meta property="og:title" content="First post">',
    );
    const p = readOpenPage(staleFeed, { url: 'https://blog.test/' }, site, freshHtml);
    expect(p.role).toBe('feed');
    expect(p.feedType).toBeDefined();
  });

  it('keeps the open page when the fetched one is stale too', () => {
    const p = readOpenPage(staleHtml, { url: SECOND }, site, staleHtml);
    expect(p.stale).toBe(true);
    expect(p.draft.url).toBe(SECOND);
  });
});

describe('tabPage', () => {
  it('keeps an unreadable tab by its title and cleaned URL', () => {
    const p = tabPage({ url: 'https://blog.test/x?utm_source=a', title: 'X' }, site);
    expect(p.draft).toMatchObject({ title: 'X', url: 'https://blog.test/x', siteId: 'blog' });
    expect(p.keys).toEqual([itemKey('blog.test', p.draft.id)]);
    expect(p.article()).toBeUndefined();
  });
});
