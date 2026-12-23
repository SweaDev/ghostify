import { browser } from 'wxt/browser';
import { fromBackground } from '@/src/sender';

it('knows the background from pages, tabs and other extensions', () => {
  const id = browser.runtime.id;
  expect(fromBackground({ id })).toBe(true);
  expect(fromBackground({ id, tab: { id: 3 } as never })).toBe(false);
  expect(fromBackground({ id: 'another-extension' })).toBe(false);
  expect(fromBackground(undefined)).toBe(false);
});
