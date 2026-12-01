import { getShowHidden, setShowHidden, watchShowHidden } from '@/src/store/show-hidden';

describe('show hidden', () => {
  it('is off by default, remembered, and reports changes', async () => {
    expect(await getShowHidden()).toBe(false);
    const seen: boolean[] = [];
    const stop = watchShowHidden((on) => seen.push(on));
    await setShowHidden(true);
    expect(await getShowHidden()).toBe(true);
    await setShowHidden(false);
    await vi.waitFor(() => expect(seen).toEqual([true, false]));
    stop();
  });
});
