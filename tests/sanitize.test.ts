// @vitest-environment jsdom
import { sanitizeHtml } from '@/src/ui/sanitize';

describe('sanitizeHtml', () => {
  it('drops scripts, styles, forms, frames and handlers (a button keeps its text)', () => {
    const out = sanitizeHtml(
      '<p onclick="x()" style="color:red">Hi</p><script>x()</script><style>p{}</style>' +
        '<form><input></form><iframe src="https://e.test"></iframe><button>b</button>',
    );
    expect(out).toBe('<p>Hi</p>b');
  });

  it('opens links in a new tab without a referrer', () => {
    const out = sanitizeHtml('<a href="https://a.test/">a</a><a>no link</a>');
    expect(out).toBe(
      '<a href="https://a.test/" target="_blank" rel="noreferrer">a</a><a>no link</a>',
    );
  });

  it('drops javascript: links', () => {
    expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
  });
});
