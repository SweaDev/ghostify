import { browser } from 'wxt/browser';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { COPY_MESSAGE, copyText, execCopy } from '@/src/background/clipboard';

const noOffscreen = () => {
  (browser as { offscreen?: unknown }).offscreen = undefined;
};
beforeEach(noOffscreen);
afterEach(() => {
  vi.restoreAllMocks();
  fakeBrowser.reset();
  noOffscreen();
});

describe('clipboard', () => {
  it('copies with navigator.clipboard where the background is a page', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    await copyText('https://a.test/');
    expect(writeText).toHaveBeenCalledWith('https://a.test/');
    vi.unstubAllGlobals();
  });

  it('asks the offscreen document on Chrome, opening it first', async () => {
    const createDocument = vi.fn(async () => {});
    (browser as { offscreen?: unknown }).offscreen = { createDocument };
    (browser.runtime as { getContexts?: unknown }).getContexts = vi.fn(async () => []);
    const send = vi
      .spyOn(browser.runtime, 'sendMessage')
      .mockRejectedValueOnce(
        new Error('Could not establish connection. Receiving end does not exist.'),
      )
      .mockResolvedValueOnce(true as never);
    await copyText('x');
    expect(createDocument).toHaveBeenCalledWith(
      expect.objectContaining({ reasons: ['WORKERS', 'CLIPBOARD'] }),
    );
    expect(send).toHaveBeenLastCalledWith({ type: COPY_MESSAGE, text: 'x' });
  });

  it('fails when the document could not copy', async () => {
    (browser as { offscreen?: unknown }).offscreen = { createDocument: vi.fn() };
    (browser.runtime as { getContexts?: unknown }).getContexts = vi.fn(async () => [{}]);
    vi.spyOn(browser.runtime, 'sendMessage').mockResolvedValue(false as never);
    await expect(copyText('x')).rejects.toThrow(/copy failed/i);
  });

  it('copies through a textarea it then removes', () => {
    const exec = vi.fn(() => true);
    (document as { execCommand: unknown }).execCommand = exec;
    expect(execCopy(document, 'hi')).toBe(true);
    expect(exec).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea')).toBeNull();
  });
});
