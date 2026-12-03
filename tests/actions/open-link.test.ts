import { browser } from 'wxt/browser';
import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { makeCtx, run } from './ctx';

const open = ATOMIC_ACTIONS.get('open-link');
const URL = 'https://dev.to/a';

afterEach(() => vi.restoreAllMocks());

describe('open-link', () => {
  it('opens the link in the tab the action came from', async () => {
    const update = vi.spyOn(browser.tabs, 'update').mockResolvedValue({} as never);
    await run(open, await makeCtx({ url: URL, tabId: 4 }));
    expect(update).toHaveBeenCalledWith(4, { url: URL });
  });

  it('uses the active tab when the action came from the popup', async () => {
    vi.spyOn(browser.tabs, 'query').mockResolvedValue([{ id: 7 }] as never);
    const update = vi.spyOn(browser.tabs, 'update').mockResolvedValue({} as never);
    await run(open, await makeCtx({ url: URL }));
    expect(update).toHaveBeenCalledWith(7, { url: URL });
  });

  it('opens a new tab when there is no tab, and nothing without a link', async () => {
    vi.spyOn(browser.tabs, 'query').mockResolvedValue([] as never);
    const create = vi.spyOn(browser.tabs, 'create').mockResolvedValue({} as never);
    await run(open, await makeCtx({ url: URL }));
    expect(create).toHaveBeenCalledWith({ url: URL });
    await run(open, await makeCtx({ tabId: 4 }));
    expect(create).toHaveBeenCalledTimes(1);
  });
});
