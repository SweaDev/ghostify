import { permalinkId, shortItemId } from 'feedgrab';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { storage } from 'wxt/utils/storage';
import { guard } from '@/src/background/guard';
import { handlers } from '@/src/background/handlers';
import { watchUpgradeNotice } from '@/src/feed/upgrade-notice';
import { db } from '@/src/store/db';
import { factoryReset } from '@/src/store/reset';
import { claimNotice } from '@/src/upgrades/notice';

const url = 'https://news.test/p/1';
const id = shortItemId(permalinkId(url));
const addOldPost = () =>
  db.items.put({
    key: `news.test:${id}`,
    id,
    host: 'news.test',
    siteId: 's',
    view: 'any',
    url,
    title: 'P',
    excerpt: '',
    state: 'ghost',
    createdAt: 1,
    updatedAt: 1,
  });
const notice = { version: '10.0.0', title: 'Longer post ids' };

beforeEach(async () => {
  vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '10.0.0' } as never);
  await Promise.all(db.tables.map((t) => t.clear()));
});

describe('the upgrade notice', () => {
  it('is given out once in total, however many tabs ask', async () => {
    await addOldPost();
    const got = await Promise.all([1, 2, 3].map(() => handlers.claimUpgradeNotice(undefined)));
    expect(got.filter(Boolean)).toEqual([notice]);
    expect(await claimNotice()).toBeNull();
    // Nor again after a reset: it was seen.
    await factoryReset('settings');
    expect(await claimNotice()).toBeNull();
  });

  it('is not for new installs, not even once they have posts', async () => {
    expect(await claimNotice()).toBeNull();
    await addOldPost();
    expect(await claimNotice()).toBeNull();
    expect(await storage.getItem('local:upgradesNoticed')).toEqual(['10.0.0']);
  });

  it('may be asked for by pages, which can not run the upgrade', () => {
    const page = { url: 'https://dev.to/', tab: { id: 1 } };
    expect(guard('claimUpgradeNotice', undefined, page, 'chrome-extension://a/')).toBeUndefined();
    expect(() => guard('runUpgrade', { version: '10.0.0' }, page, 'chrome-extension://a/')).toThrow(
      /not allowed/,
    );
  });

  const host = () => document.querySelector('[data-ghostify-notice]');
  const press = (text: string) =>
    [...(host()?.shadowRoot?.querySelectorAll('button') ?? [])]
      .find((b) => b.textContent === text)
      ?.click();

  it('shows on the page with a way to the upgrade, and goes when it is answered', async () => {
    const open = vi.fn(async () => {});
    const claim = vi.fn(async () => notice);
    const stop = watchUpgradeNotice(document, { claim, open }, () => {});
    await vi.waitFor(() => expect(host()).toBeTruthy());
    expect(host()?.shadowRoot?.textContent).toContain('Ghostify 10.0.0 is here');
    press('See upgrade options');
    expect(open).toHaveBeenCalledOnce();
    expect(host()).toBeNull();
    stop();
    const again = watchUpgradeNotice(document, { claim, open }, () => {});
    await vi.waitFor(() => expect(host()).toBeTruthy());
    press('Dismiss');
    expect(host()).toBeNull();
    expect(open).toHaveBeenCalledOnce();
    again();
  });

  it('waits in a background tab until the tab is looked at', async () => {
    let state = 'hidden';
    const spy = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockImplementation(() => state as DocumentVisibilityState);
    const claim = vi.fn(async () => null);
    const stop = watchUpgradeNotice(document, { claim, open: async () => {} }, () => {});
    expect(claim).not.toHaveBeenCalled();
    state = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(claim).toHaveBeenCalledOnce();
    stop();
    spy.mockRestore();
  });
});
