import { checkPurpose } from '@/src/ai/check';
import { buttonSpot } from '@/src/feed/ghost-button';
import { DEFAULT_SETTINGS, saveSettings, withDefaults } from '@/src/store/settings';

describe('stored settings', () => {
  it('keeps what is right, whatever is next to it', () => {
    const ghostButton = { corner: 'bottom-left', vertical: 20, horizontal: 0 } as const;
    const sort = { by: 'relevance', order: 'random', seed: 7 } as const;
    const general = { provider: 'openrouter', model: 'a/b', systemOne: false } as const;
    const s = withDefaults({
      ai: { ...DEFAULT_SETTINGS.ai, general, ollamaBaseUrl: 'http://10.0.0.2:11434/' },
      ui: { ...DEFAULT_SETTINGS.ui, theme: 'dark', ghostButton, sort },
    });
    expect(s.ui).toMatchObject({ theme: 'dark', ghostButton, sort });
    expect(s.ai).toMatchObject({ general, ollamaBaseUrl: 'http://10.0.0.2:11434/' });
    expect(withDefaults(s)).toEqual(s);
  });

  it('replaces damaged values, which pages compute with', () => {
    const s = withDefaults({
      ui: {
        theme: 'pink',
        sort: { by: 1, order: null, seed: 'x' },
        ghostButton: { corner: 5, vertical: 'x', horizontal: 9999 },
        siteGhostButtons: { a: null, b: { corner: 'top-left' } },
      },
      ai: { general: { provider: 'nobody' }, prompts: { ask: 3 }, device: 'tpu', ollamaBaseUrl: 1 },
    } as never);
    const d = DEFAULT_SETTINGS;
    expect(s.ui.theme).toBe('system');
    expect(s.ui.sort).toEqual(d.ui.sort);
    expect(s.ui.ghostButton).toEqual({ corner: 'top-right', vertical: 8, horizontal: 200 });
    expect(s.ui.siteGhostButtons.a).toEqual(d.ui.ghostButton);
    expect(s.ui.siteGhostButtons.b).toEqual({ ...d.ui.ghostButton, corner: 'top-left' });
    expect(s.ai).toEqual(d.ai);
    expect(() => buttonSpot(new DOMRect(0, 0, 100, 100), s.ui.ghostButton, 36)).not.toThrow();
  });
});

it('stopping a model test ends its request', async () => {
  const ai = { ...DEFAULT_SETTINGS.ai, general: { provider: 'ollama', model: 'm' } as const };
  await saveSettings({ ...DEFAULT_SETTINGS, ai });
  const ac = new AbortController();
  let asked = false;
  const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    if (String(url).endsWith('/api/tags')) return Response.json({ models: [{ name: 'm' }] });
    asked = true;
    return new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    });
  });
  const test = checkPurpose('general', ac.signal);
  await vi.waitFor(() => expect(asked).toBe(true));
  ac.abort(new Error('Stopped'));
  await expect(test).rejects.toThrow('Stopped');
  f.mockRestore();
});
