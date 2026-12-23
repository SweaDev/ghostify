import { cleanDraft, safeUrl } from '@/src/background/clean';
import { guard, isContentScript } from '@/src/background/guard';
import { parseSitesJson } from '@/src/sites/io';

const EXT = 'chrome-extension://abc/';
const page = { url: 'https://dev.to/latest', tab: { id: 1 } };
const draft = {
  id: 'a',
  host: 'dev.to',
  siteId: 'devto',
  view: 'loggedOut' as const,
  title: 'A',
  excerpt: 'x',
};

describe('sender guard', () => {
  it('tells content scripts from extension pages', () => {
    expect(isContentScript(page, EXT)).toBe(true);
    expect(isContentScript({ url: `${EXT}dashboard.html`, tab: { id: 2 } }, EXT)).toBe(false);
    expect(isContentScript({ url: `${EXT}popup.html` }, EXT)).toBe(false);
  });

  it('lets extension pages send anything', () => {
    expect(guard('listItems', {}, { url: `${EXT}dashboard.html` }, EXT)).toEqual({});
  });

  it('limits content scripts to feed messages for their own host', () => {
    expect(() => guard('listItems', {}, page, EXT)).toThrow(/not allowed/);
    expect(() => guard('addSite', { tabId: 3 }, page, EXT)).toThrow(/not allowed/);
    expect(() => guard('ghostify', { ...draft, host: 'evil.com' }, page, EXT)).toThrow(/host/);
    expect(() => guard('isGhosted', { host: 'x.com', ids: [] }, page, EXT)).toThrow(/host/);
    expect(() => guard('unghost', { key: 'x.com:a' }, page, EXT)).toThrow(/host/);
    expect(guard('unghost', { key: 'dev.to:a' }, page, EXT)).toEqual({ key: 'dev.to:a' });
    const ids = Array.from({ length: 900 }, (_, i) => `${i}`);
    expect(guard('isGhosted', { host: 'dev.to', ids }, page, EXT).ids).toHaveLength(500);
    expect(guard('ghostify', draft, page, EXT).title).toBe('A');
  });

  it('refuses a message without a rule, from anyone', () => {
    for (const type of ['nope', 'toString', '__proto__'])
      for (const from of [page, { url: `${EXT}dashboard.html` }])
        expect(() => guard(type as never, {} as never, from, EXT)).toThrow(/unknown message/);
  });

  it('keeps messages of Ghostify pages away from web pages', () => {
    const key = 'dev.to:a';
    const denied = /not allowed from web pages/;
    expect(() => guard('runAction', { key, actionId: 'later' }, page, EXT)).toThrow(denied);
    expect(() => guard('setState', { key, state: 'later' }, page, EXT)).toThrow(denied);
    expect(() => guard('ask', { key, question: 'x' }, page, EXT)).toThrow(denied);
    expect(() => guard('aiAll', { action: 'stop' }, page, EXT)).toThrow(denied);
    expect(() => guard('openGrabWindow', { token: 7 as never }, page, EXT)).toThrow(/bad grab/);
    expect(guard('openGrabWindow', { token: 't', tabId: 99 }, page, EXT)).toEqual({
      token: 't',
      tabId: 1,
    });
  });

  it('passes only well-formed AI requests to a model', () => {
    const req = {
      task: 'classify',
      criteria: ['crypto hype'],
      items: [{ id: 'i_1', text: 'Buy' }],
    };
    expect(guard('llm', { req }, page, EXT)).toEqual({ req });
    for (const bad of [undefined, {}, { task: 'run', prompt: 'x' }, { ...req, criteria: [] }])
      expect(() => guard('llm', { req: bad }, page, EXT)).toThrow(/malformed AI request/);
    expect(() => guard('llm', { req: {} }, { url: `${EXT}dashboard.html` }, EXT)).toThrow(
      /malformed/,
    );
  });

  it('marks actions from web pages, for their own host only, without rule labels', () => {
    const auto = { ruleId: 'r', criteria: 'c', confidence: 1 };
    const a = guard('act', { draft: { ...draft, auto }, actionId: 'later' }, page, EXT);
    expect(a).toMatchObject({ actionId: 'later', fromPage: true, draft: { id: 'a' } });
    expect('auto' in a.draft).toBe(false);
    expect(() =>
      guard('act', { draft: { ...draft, host: 'evil.com' }, actionId: 'later' }, page, EXT),
    ).toThrow(/host/);
    expect(() => guard('act', { draft, actionId: 7 as never }, page, EXT)).toThrow(/action/);
    expect(() => guard('undoAction', { key: 'x.com:a' }, page, EXT)).toThrow(/host/);
    expect(() => guard('runAction', { key: 'dev.to:a', actionId: 'later' }, page, EXT)).toThrow(
      /not allowed/,
    );
    const ext = guard('act', { draft, actionId: 'later' }, { url: `${EXT}dashboard.html` }, EXT);
    expect(ext.fromPage).toBeUndefined();
  });

  it("gives actions the sender's tab, never one the sender names", () => {
    expect(guard('act', { draft, actionId: 'later', tabId: 9 }, page, EXT).tabId).toBe(1);
    const dash = { url: `${EXT}dashboard.html`, tab: { id: 2 } };
    expect(guard('runAction', { key: 'dev.to:a', actionId: 'view', tabId: 9 }, dash, EXT)).toEqual({
      key: 'dev.to:a',
      actionId: 'view',
      tabId: 2,
    });
    const popup = { url: `${EXT}popup.html` };
    expect(guard('runAction', { key: 'k', actionId: 'view', tabId: 9 }, popup, EXT)).toEqual({
      key: 'k',
      actionId: 'view',
    });
    expect('tabId' in guard('act', { draft, actionId: 'later' }, popup, EXT)).toBe(false);
  });
});

describe('draft cleaning', () => {
  it('keeps only http(s) links and clamps text', () => {
    const d = cleanDraft({
      ...draft,
      url: 'javascript:alert(1)',
      image: 'https://img/x.png',
      title: 't'.repeat(1000),
      excerpt: 'e'.repeat(5000),
    });
    expect(d.url).toBeUndefined();
    expect(d.image).toBe('https://img/x.png');
    expect(d.title).toHaveLength(300);
    expect(d.excerpt).toHaveLength(2000);
    expect(safeUrl('data:text/html,hi')).toBeUndefined();
    expect(
      cleanDraft({ ...draft, auto: { ruleId: 'r', criteria: 'c', confidence: 7 } }).auto,
    ).toEqual({ ruleId: 'r', criteria: 'c', confidence: 1 });
    expect(cleanDraft({ ...draft, feedId: 'f'.repeat(500) }).feedId).toHaveLength(200);
    expect('feedId' in cleanDraft(draft)).toBe(false);
  });

  it('keeps a valid page role and a bounded site name', () => {
    const d = cleanDraft({ ...draft, page: 'feed', siteName: 's'.repeat(500) });
    expect(d.page).toBe('feed');
    expect(d.siteName).toHaveLength(120);
    const bad = cleanDraft({ ...draft, page: 'nope' as never, siteName: '' });
    expect('page' in bad).toBe(false);
    expect('siteName' in bad).toBe(false);
  });

  it('keeps only valid kinds, dates, http(s) media and images, and bounded html', () => {
    const d = cleanDraft({
      ...draft,
      kind: 'video',
      publishedAt: '2026-01-02T00:00:00.000Z',
      images: [
        { src: 'javascript:x' },
        { src: 'https://i.test/a.jpg', alt: 'a', width: -3, height: 200 },
        ...Array.from({ length: 20 }, (_, i) => ({ src: `https://i.test/${i}.jpg` })),
      ],
      media: {
        kind: 'video',
        url: 'data:video/mp4,AA',
        embedUrl: 'https://www.youtube-nocookie.com/embed/x',
        provider: 'youtube',
        duration: 61.4,
        width: Number.NaN,
      },
      html: '<p>hi</p>',
    });
    expect(d.kind).toBe('video');
    expect(d.publishedAt).toBe('2026-01-02T00:00:00.000Z');
    expect(d.images?.[0]).toEqual({ src: 'https://i.test/a.jpg', alt: 'a', height: 200 });
    expect(d.images?.length).toBeLessThanOrEqual(8);
    expect(d.media).toEqual({
      kind: 'video',
      embedUrl: 'https://www.youtube-nocookie.com/embed/x',
      provider: 'youtube',
      duration: 61,
    });
    expect(d.html).toBe('<p>hi</p>');
    const odd = cleanDraft({
      ...draft,
      kind: 'podcast' as never,
      publishedAt: 'yesterday',
      media: { kind: 'game' as never },
      html: 'x'.repeat(30_000),
    });
    expect(['kind', 'publishedAt', 'media', 'html'].filter((k) => k in odd)).toEqual([]);
  });
});

describe('site import validation', () => {
  const site = (patch: object) =>
    JSON.stringify([{ id: 's', hostname: 'example.com', label: 'E', profiles: [], ...patch }]);
  it('rejects odd hostnames and malformed rules', () => {
    expect(() => parseSitesJson(site({ hostname: '*' }))).toThrow(/hostname/);
    expect(() => parseSitesJson(site({ hostname: 'a.com/x' }))).toThrow(/hostname/);
    expect(() => parseSitesJson(site({ rules: [{ id: 'r', criteria: 3 }] }))).toThrow(/criteria/);
    expect(parseSitesJson(site({ rules: [{ id: 'r', criteria: ' x ' }] }))[0]?.rules).toEqual([
      { id: 'r', criteria: 'x', enabled: true },
    ]);
  });

  it('validates and cleans the ignored query parameters', () => {
    expect(() => parseSitesJson(site({ ignoreParams: 'pp' }))).toThrow(/ignoreParams/);
    expect(() => parseSitesJson(site({ ignoreParams: [1] }))).toThrow(/ignoreParams/);
    expect(
      parseSitesJson(site({ ignoreParams: [' si', 'pp', 'a&b', 'pp'] }))[0]?.ignoreParams,
    ).toEqual(['pp', 'si']);
    expect('ignoreParams' in (parseSitesJson(site({ ignoreParams: [] }))[0] ?? {})).toBe(false);
  });
});
