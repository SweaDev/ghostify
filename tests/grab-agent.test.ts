import { popOutPanel } from '@/src/grab/agent';

describe('Grab pop-out', () => {
  it('hides the dock only once the window opened', async () => {
    const dock = { hide: vi.fn() };
    await popOutPanel(() => Promise.resolve(), dock);
    expect(dock.hide).toHaveBeenCalledOnce();
  });

  it('keeps the dock when the window did not open', async () => {
    const dock = { hide: vi.fn() };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await popOutPanel(() => Promise.reject(new Error('ended')), dock);
    expect(dock.hide).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
