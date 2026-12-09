// @vitest-environment jsdom
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { loadOpenPage } from '@/src/ui/useCurrentPage';

const TAB = { id: 3, url: 'https://blog.test/p/second', title: 'Tab' };
const stale = `<html><head><title>Second post</title><link rel="canonical" href="https://blog.test/p/first">
<meta property="og:title" content="First post"></head><body><p>Second</p></body></html>`;
const fresh = `<html><head><title>Second post</title><link rel="canonical" href="${TAB.url}">
<meta property="og:title" content="Second post, fetched"></head><body></body></html>`;

/** `executeScript` answering the page's HTML, then the refetch. */
function scripting(...results: (string | null | Error)[]) {
  const executeScript = vi.fn(async () => {
    const r = results.shift();
    if (r instanceof Error) throw r;
    return [{ frameId: 0, result: r }];
  });
  Object.assign(fakeBrowser, { scripting: { executeScript } });
  return executeScript;
}

afterEach(() => {
  Reflect.deleteProperty(fakeBrowser, 'scripting');
});

describe('loadOpenPage', () => {
  it('reads a page once when its head is its own', async () => {
    const run = scripting(fresh);
    const p = await loadOpenPage(TAB, undefined);
    expect(p.draft.title).toBe('Second post, fetched');
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('fetches a stale page again and describes that', async () => {
    const run = scripting(stale, fresh);
    const p = await loadOpenPage(TAB, undefined);
    expect(run).toHaveBeenCalledTimes(2);
    expect(p.stale).toBeUndefined();
    expect(p.draft).toMatchObject({ title: 'Second post, fetched', url: TAB.url });
  });

  it('keeps the stale-aware read when the page cannot be fetched again', async () => {
    for (const failed of [null, new Error('gone')]) {
      scripting(stale, failed);
      const p = await loadOpenPage(TAB, undefined);
      expect(p.stale).toBe(true);
      expect(p.draft).toMatchObject({ title: 'Second post', url: TAB.url });
    }
  });

  it('falls back to the tab when the page cannot be read', async () => {
    scripting('<html><body>x</body></html>');
    const read = vi.spyOn(await import('@/src/ui/page-draft'), 'readOpenPage');
    read.mockImplementation(() => {
      throw new Error('bad');
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const p = await loadOpenPage(TAB, undefined);
    expect(read).toHaveBeenCalled();
    expect(p.draft).toMatchObject({ title: 'Tab', page: 'page' });
    read.mockRestore();
    warn.mockRestore();
  });

  it('falls back to the tab when scripts are refused', async () => {
    scripting(new Error('refused'));
    const p = await loadOpenPage(TAB, undefined);
    expect(p.draft).toMatchObject({ title: 'Tab', url: TAB.url, page: 'page' });
  });
});
