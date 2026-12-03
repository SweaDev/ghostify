import { browser } from 'wxt/browser';
import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { makeCtx, run } from './ctx';

const open = ATOMIC_ACTIONS.get('open-tab');
const URL = 'https://dev.to/a';

afterEach(() => vi.restoreAllMocks());

describe('open-tab', () => {
  it('opens a new tab next to the origin tab and switches to it by default', async () => {
    const create = vi.spyOn(browser.tabs, 'create').mockResolvedValue({} as never);
    await run(open, await makeCtx({ url: URL, tabId: 3 }));
    expect(create).toHaveBeenCalledWith({ url: URL, active: true, openerTabId: 3 });
  });

  it('opens in the background, and without an opener that is gone', async () => {
    const create = vi
      .spyOn(browser.tabs, 'create')
      .mockRejectedValueOnce(new Error('No tab with id: 3'))
      .mockResolvedValue({} as never);
    await run(open, await makeCtx({ url: URL, tabId: 3 }), { active: 'no' });
    expect(create).toHaveBeenLastCalledWith({ url: URL, active: false });
  });

  it('does nothing without a link or with an unsafe one', async () => {
    const create = vi.spyOn(browser.tabs, 'create').mockResolvedValue({} as never);
    await run(open, await makeCtx());
    await run(open, await makeCtx({ url: 'javascript:alert(1)' }));
    expect(create).not.toHaveBeenCalled();
  });
});
