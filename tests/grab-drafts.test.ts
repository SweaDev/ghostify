import { detectFromSelector } from 'feedgrab';
import { Drafts } from '@/src/grab/drafts';
import { GrabSession } from '@/src/grab/session';

const URL_ = 'https://news.test/';
beforeEach(() => {
  document.body.innerHTML = `<main id="list">${[1, 2, 3, 4]
    .map(
      (n) =>
        `<article><h2><a href="/p/${n}?s=${n}">Post number ${n}</a></h2><p>What post ${n} is about, in a sentence that is long enough to read like one.</p><img src="/i/${n}.jpg"></article>`,
    )
    .join('')}</main>`;
});
const feed = (name?: string) => ({
  ...detectFromSelector(document, {
    container: { type: 'css', value: '#list' },
    item: { type: 'css', value: ':scope > article' },
  }),
  ...(name && { name }),
});

describe('grab drafts', () => {
  it('reads a feed once, until the page or the ignored parameters may have changed', () => {
    let ignore: string[] = [];
    const drafts = new Drafts(document, URL_, () => ignore);
    const d = feed();
    const first = drafts.check(d);
    expect(first.items).toHaveLength(4);
    expect(drafts.check(d)).toBe(first);
    ignore = ['s'];
    const ignored = drafts.check(d);
    expect(ignored.items[0]?.permalink).toBe('https://news.test/p/1');
    document.querySelector('article')?.remove();
    expect(drafts.check(d)).toBe(ignored);
    drafts.forget();
    expect(drafts.check(d).items).toHaveLength(3);
  });

  it('names feeds after the page, keeps given names and refuses taken ones', () => {
    const drafts = new Drafts(document, URL_, () => []);
    drafts.add(feed('Front page'), true);
    drafts.add({ ...feed(), id: 'fd_2' }, false);
    drafts.nameAll('/', new Set(['home-feed-1']));
    const [[, a], [, b]] = drafts.all() as [[string, never], [string, never]];
    expect([a, b].map((x: { descriptor: { name?: string } }) => x.descriptor.name)).toEqual([
      'Front page',
      'home-feed-2',
    ]);
    expect(() => drafts.rename(b, ' Front page ', new Set())).toThrow(/already has a feed/);
    expect(() => drafts.rename(b, 'Elsewhere', new Set(['Elsewhere']))).toThrow();
  });

  it('a command on the feeds step reads the page once per feed', async () => {
    const none = () => {};
    const s = new GrabSession({
      doc: document,
      url: URL_,
      getSites: async () => [],
      saveSite: async () => {},
      saveSample: async () => {},
      pick: () => Promise.reject(new Error('no pick')),
      cancelPick: none,
      highlight: none,
      scrollTo: none,
      dock: { side: 'right', size: 400 },
      saveDock: none,
      popOut: none,
      close: none,
    });
    await s.init();
    expect(s.state.feeds.length).toBeGreaterThan(0);
    const container = s.state.feeds[0]?.container.value as string;
    const query = vi.spyOn(document, 'querySelectorAll');
    await s.run({ type: 'select', id: s.state.feeds[0]?.id as string });
    expect(query.mock.calls.filter(([q]) => q === container)).toHaveLength(1);
    query.mockRestore();
  });
});
