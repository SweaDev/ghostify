import { browser } from 'wxt/browser';
import { ATOMIC_ACTIONS } from '@/src/actions/registry';
import { makeCtx, run } from './ctx';

const open = ATOMIC_ACTIONS.get('open-window');

afterEach(() => vi.restoreAllMocks());

describe('open-window', () => {
  it('opens the link in a new focused window, and nothing without one', async () => {
    const create = vi.spyOn(browser.windows, 'create').mockResolvedValue({} as never);
    await run(open, await makeCtx({ url: 'https://dev.to/a' }));
    expect(create).toHaveBeenCalledWith({ url: 'https://dev.to/a', focused: true });
    await run(open, await makeCtx());
    expect(create).toHaveBeenCalledTimes(1);
  });
});
