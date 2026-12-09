import { clampSize } from '@/src/grab/dock';

describe('clampSize', () => {
  const win = { innerWidth: 1000, innerHeight: 600 };
  it('keeps the panel between 300 px and 85% of the docked side', () => {
    expect(clampSize('right', 100, win)).toBe(300);
    expect(clampSize('right', 2000, win)).toBe(850);
    expect(clampSize('bottom', 2000, win)).toBe(510);
    expect(clampSize('left', 420.6, win)).toBe(421);
  });
});
