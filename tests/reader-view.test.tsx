// @vitest-environment jsdom
// DOMPurify needs a spec-complete DOM, as in tests/reader.test.ts.
import { cleanup, render } from '@testing-library/react';
import type { ContentRow, GhostItem } from '@/src/store/db';
import { ReaderView } from '@/src/ui/ReaderView';

afterEach(cleanup);

it('sanitizes the stored article, which a restored backup file can hold anything in', () => {
  const content: ContentRow = {
    key: 'x.test:a',
    url: 'https://x.test/a',
    title: 'Post',
    html: '<p style="position:fixed" onclick="x()">Read <a href="https://x.test/b">this</a></p><form action="https://evil.test"><input name="password"></form>',
    text: 'Read this',
    fetchedAt: 1,
  };
  const { container } = render(
    <ReaderView
      item={{ host: 'x.test' } as GhostItem}
      grab={{ content, grabbed: true, busy: false, grab: async () => true }}
    />,
  );
  const article = container.querySelector('.reader') as HTMLElement;
  expect(article.textContent).toBe('Read this');
  expect(article.querySelector('form, input, [style], [onclick]')).toBeNull();
  expect(article.querySelector('a')?.getAttribute('target')).toBe('_blank');
});
