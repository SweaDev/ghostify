import { storage } from 'wxt/utils/storage';
import {
  getHiddenView,
  type HiddenView,
  setHiddenView,
  toHiddenView,
  watchHiddenView,
} from '@/src/store/show-hidden';

describe('hidden view', () => {
  it('is hidden by default, remembered, and reports changes', async () => {
    expect(await getHiddenView()).toBe('hidden');
    const seen: HiddenView[] = [];
    const stop = watchHiddenView((v) => seen.push(v));
    await setHiddenView('blurred');
    expect(await getHiddenView()).toBe('blurred');
    await setHiddenView('shown');
    expect(await getHiddenView()).toBe('shown');
    await setHiddenView('hidden');
    await vi.waitFor(() => expect(seen).toEqual(['blurred', 'shown', 'hidden']));
    stop();
  });

  it("reads an older version's switch: on is blurred, off is hidden", async () => {
    await storage.setItem('local:showHidden', true);
    expect(await getHiddenView()).toBe('blurred');
    await storage.setItem('local:showHidden', false);
    expect(await getHiddenView()).toBe('hidden');
    expect(toHiddenView('nope')).toBe('hidden');
    expect(toHiddenView(null)).toBe('hidden');
  });
});
