import { DEVTO_SITE } from '@/src/sites/defaults';
import { applyPageEdit, editPage, pageDraft } from '@/src/sites/edit';
import type { Site } from '@/src/sites/model';
import { ensureDefaultSites, getSites, saveSite } from '@/src/sites/registry';

const site: Site = {
  ...DEVTO_SITE,
  profiles: DEVTO_SITE.profiles.filter((e) => e.view === 'loggedOut'),
};
const top = site.profiles.findIndex((e) => e.profile.pathPattern === '/top/*');
const entry = site.profiles[top];
if (!entry) throw new Error('fixture lacks /top/*');

describe('applyPageEdit', () => {
  it('updates path, view and changed selectors; edited feeds get a new id', () => {
    const d = pageDraft(entry);
    const [first] = d.feeds;
    if (!first) throw new Error('no feed');
    d.pathPattern = ' /top/week ';
    d.view = 'any';
    d.feeds[0] = { ...first, item: { type: 'css', value: '  :scope article ' } };
    const next = applyPageEdit(site, top, d).profiles[top];
    expect(next?.view).toBe('any');
    expect(next?.profile.pathPattern).toBe('/top/week');
    const feed = next?.profile.feeds[0];
    expect(feed?.item.value).toBe(':scope article');
    expect(feed?.id).not.toBe(entry.profile.feeds[0]?.id);
    expect(feed).toMatchObject({ source: 'manual', confirmed: true });
  });

  it('saves the content type and field rules, checks their selectors, and clears them', () => {
    const d = pageDraft(entry);
    const [first] = d.feeds;
    if (!first) throw new Error('no feed');
    expect(first.content?.type).toBe('post');
    d.feeds[0] = {
      ...first,
      content: { type: 'video', fields: { title: { selector: { type: 'css', value: ' h2 a ' } } } },
    };
    const feed = applyPageEdit(site, top, d).profiles[top]?.profile.feeds[0];
    expect(feed?.content).toEqual({
      type: 'video',
      fields: { title: { selector: { type: 'css', value: 'h2 a' } } },
    });
    d.feeds[0] = {
      ...first,
      content: { type: 'post', fields: { author: { selector: { type: 'css', value: '[[' } } } },
    };
    expect(() => applyPageEdit(site, top, d)).toThrow(/author field selector/);
    const { content: _, ...plain } = first;
    d.feeds[0] = plain;
    expect(applyPageEdit(site, top, d).profiles[top]?.profile.feeds[0]?.content).toBeUndefined();
  });

  it('names feeds: a new name, the next automatic one for a blank, and never one twice', () => {
    const d = pageDraft(entry);
    const [first, second] = d.feeds;
    if (!first || !second) throw new Error('no feeds');
    expect([first.name, second.name]).toEqual(['top-feed-1', 'top-feed-2']);
    const names = (feeds: typeof d.feeds, pathPattern = d.pathPattern) => {
      const res = editPage(site, top, { ...d, pathPattern, feeds });
      return [res.site.profiles[top]?.profile.feeds.map((f) => f.name), res.names];
    };
    // A selector edit gives the feed a new id, not a new name.
    const item = { type: 'css' as const, value: ':scope article' };
    expect(names([{ ...first, item }, second])).toEqual([['top-feed-1', 'top-feed-2'], {}]);
    expect(names([{ ...first, name: ' Best of ' }, second])).toEqual([
      ['Best of', 'top-feed-2'],
      { 'top-feed-1': 'Best of' },
    ]);
    expect(names([first, { ...second, name: '' }], '/hot')).toEqual([
      ['top-feed-1', 'hot-feed-1'],
      { 'top-feed-2': 'hot-feed-1' },
    ]);
    expect(
      names([
        { ...first, name: 'top-feed-2' },
        { ...second, name: 'top-feed-1' },
      ]),
    ).toEqual([
      ['top-feed-2', 'top-feed-1'],
      { 'top-feed-1': 'top-feed-2', 'top-feed-2': 'top-feed-1' },
    ]);
    for (const name of ['top-feed-2', 'home-feed-1'])
      expect(() => names([{ ...first, name }, second])).toThrow(
        `This site already has a feed named ${name}.`,
      );
  });

  it('keeps feed ids when selectors are unchanged', () => {
    const next = applyPageEdit(site, top, pageDraft(entry)).profiles[top];
    expect(next?.profile.feeds.map((f) => f.id)).toEqual(entry.profile.feeds.map((f) => f.id));
  });

  it('rejects bad paths, duplicate pages and invalid selectors', () => {
    const edit = (patch: (d: ReturnType<typeof pageDraft>) => void) => {
      const d = pageDraft(entry);
      patch(d);
      return () => applyPageEdit(site, top, d);
    };
    expect(edit((d) => (d.pathPattern = 'top'))).toThrow(/start with \//);
    expect(edit((d) => (d.pathPattern = '/latest'))).toThrow(/already has a page/);
    expect(
      edit((d) => {
        d.pathPattern = '/latest';
        d.view = 'loggedIn';
      }),
    ).not.toThrow();
    const sel = (value: string) =>
      edit((d) => {
        const f = d.feeds[0];
        if (f) d.feeds[0] = { ...f, container: { type: 'css', value } };
      });
    expect(sel(' ')).toThrow(/empty/);
    expect(sel('div[')).toThrow(/not a valid CSS selector/);
  });

  it('edits the post link on the feed; only container/item edits rename the feed', () => {
    const id = entry.profile.feeds[0]?.id ?? '';
    const d = pageDraft(entry);
    const [first] = d.feeds;
    if (!first) throw new Error('no feed');
    expect(first.link.value).toBe('');
    d.feeds[0] = { ...first, link: { type: 'css', value: ' h2 a ' } };
    const linked = editPage(site, top, d);
    expect(linked.renamed).toEqual({});
    const feed = linked.site.profiles[top]?.profile.feeds[0];
    expect(feed).toMatchObject({ id, permalink: { type: 'css', value: 'h2 a' } });
    expect(pageDraft(linked.site.profiles[top] ?? entry).feeds[0]?.link.value).toBe('h2 a');

    d.feeds[0] = {
      ...first,
      item: { type: 'css', value: 'li' },
      link: { type: 'css', value: 'a' },
    };
    const moved = editPage(site, top, d);
    const newId = moved.site.profiles[top]?.profile.feeds[0]?.id ?? '';
    expect(moved.renamed).toEqual({ [id]: newId });
    expect(moved.site.profiles[top]?.profile.feeds[0]?.permalink?.value).toBe('a');

    d.feeds[0] = { ...first, link: { type: 'css', value: 'a[' } };
    expect(() => applyPageEdit(site, top, d)).toThrow(
      /Link selector \(top-feed-1\) is not a valid CSS/,
    );
    d.feeds[0] = { ...first, link: { type: 'css', value: '  ' } };
    const cleared = applyPageEdit(linked.site, top, d).profiles[top]?.profile.feeds[0];
    expect(cleared).not.toHaveProperty('permalink');
  });

  it('saves and clears the post link query parameters without renaming the feed', () => {
    const id = entry.profile.feeds[0]?.id ?? '';
    const d = pageDraft(entry);
    const [first] = d.feeds;
    if (!first) throw new Error('no feed');
    expect(first).not.toHaveProperty('params');
    d.feeds[0] = { ...first, params: ['v', 'list'] };
    const kept = editPage(site, top, d);
    expect(kept.renamed).toEqual({});
    const feed = kept.site.profiles[top]?.profile.feeds[0];
    expect(feed).toMatchObject({ id, permalinkParams: ['list', 'v'] });
    expect(feed).not.toHaveProperty('permalink');
    expect(pageDraft(kept.site.profiles[top] ?? entry).feeds[0]?.params).toEqual(['list', 'v']);
    d.feeds[0] = { ...first, params: [] };
    const none = applyPageEdit(site, top, d).profiles[top]?.profile.feeds[0];
    expect(none?.permalinkParams).toEqual([]);
    d.feeds[0] = first;
    const reset = applyPageEdit(kept.site, top, d).profiles[top]?.profile.feeds[0];
    expect(reset).not.toHaveProperty('permalinkParams');
  });

  it('survives the built-in selector refresh on startup', async () => {
    const d = pageDraft(entry);
    const [first] = d.feeds;
    if (!first) throw new Error('no feed');
    d.feeds[0] = { ...first, container: { type: 'css', value: '#mine' } };
    await saveSite(applyPageEdit(site, top, d));
    await ensureDefaultSites();
    const page = (await getSites())[0]?.profiles.find((e) => e.profile.pathPattern === '/top/*');
    expect(page?.profile.feeds[0]?.container.value).toBe('#mine');
  });
});
