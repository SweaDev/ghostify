import { bareHost, isRecord, safeUrl, sleep } from '@/src/util';

describe('util', () => {
  it('isRecord takes plain objects only', () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord([])).toBe(false);
    expect(isRecord(null)).toBe(false);
    expect(isRecord('x')).toBe(false);
  });

  it('bareHost drops a leading www.', () => {
    expect(bareHost('www.dev.to')).toBe('dev.to');
    expect(bareHost('blog.www.test')).toBe('blog.www.test');
  });

  it('safeUrl keeps absolute http(s) URLs, resolving against a base', () => {
    expect(safeUrl('https://a.test/x')).toBe('https://a.test/x');
    expect(safeUrl('/p', 'https://a.test/x')).toBe('https://a.test/p');
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeUrl('/p')).toBeUndefined();
    expect(safeUrl(7)).toBeUndefined();
  });

  it('sleep waits', async () => {
    const t = Date.now();
    await sleep(15);
    expect(Date.now() - t).toBeGreaterThanOrEqual(10);
  });
});
