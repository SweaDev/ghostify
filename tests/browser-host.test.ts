import { DeviceUnsupportedError, specFor, specKey } from '@/src/ai/browser/catalog';
import { gatedFetch } from '@/src/ai/browser/gate';
import { BrowserHost, type Channel, ready } from '@/src/ai/browser/host';
import type { HostEnvelope, HostEvent } from '@/src/ai/browser/protocol';
import { deleteModel, downloadModel, isDownloaded } from '@/src/background/browser-models';
import { downloadedItem, downloadsItem } from '@/src/store/browser-models';

/** A channel whose worker side is `reply` (it gets each request and an emit function). */
function fakeChannel(reply: (m: HostEnvelope, emit: (e: HostEvent) => void) => void) {
  const listeners: ((e: HostEvent) => void)[] = [];
  const closers: (() => void)[] = [];
  const sent: HostEnvelope[] = [];
  const emit = (e: HostEvent) =>
    queueMicrotask(() => {
      for (const l of listeners) l(e);
    });
  const ch: Channel = {
    post: (m) => {
      sent.push(m);
      reply(m, emit);
    },
    onEvent: (cb) => listeners.push(cb),
    onClose: (cb) => closers.push(cb),
  };
  return {
    ch,
    sent,
    close: () => {
      for (const c of closers) c();
    },
  };
}

const spec = specFor('Xenova/all-MiniLM-L6-v2', 'embedding', 'wasm');

describe('browser model catalog', () => {
  it('picks the precision per device and accepts any repo id', () => {
    expect(spec).toMatchObject({ task: 'feature-extraction', dtype: 'q8', pooling: 'mean' });
    expect(specFor('Xenova/all-MiniLM-L6-v2', 'embedding', 'webgpu').dtype).toBe('fp16');
    expect(specFor('acme/tiny-chat', 'general', 'wasm')).toMatchObject({
      task: 'text-generation',
      dtype: 'q4',
    });
    expect(specKey(spec)).toBe('Xenova/all-MiniLM-L6-v2@q8');
    expect(() => specFor('../etc', 'general', 'wasm')).toThrow(/Hugging Face/);
  });

  it('refuses a device a known model cannot run on', () => {
    const gemma = 'onnx-community/gemma-3-270m-it-ONNX';
    expect(() => specFor(gemma, 'general', 'wasm')).toThrow(DeviceUnsupportedError);
    expect(specFor(gemma, 'general', 'webgpu').dtype).toBe('q4f16');
  });
});

describe('fetch gate', () => {
  it('lets only allowed models reach Hugging Face', async () => {
    const base = vi.fn(async () => new Response('ok')) as unknown as typeof fetch;
    const f = gatedFetch(base, new Set(['a/b']));
    await f('https://huggingface.co/a/b/resolve/main/config.json');
    await expect(f('https://huggingface.co/c/d/resolve/main/config.json')).rejects.toThrow(
      /not downloaded/,
    );
    await f('chrome-extension://x/assets/ort.wasm');
    expect(base).toHaveBeenCalledTimes(2);
  });
});

describe('BrowserHost', () => {
  it('matches events to calls: progress, deltas and results', async () => {
    const { ch } = fakeChannel((m, emit) => {
      if (m.req.op !== 'generate') return;
      emit({ id: m.id, type: 'delta', text: 'Hi' });
      emit({ id: m.id, type: 'done', result: { text: 'Hi', outputTokens: 1, finish: 'stop' } });
    });
    const host = new BrowserHost(async () => ch);
    const deltas: string[] = [];
    const r = await host.call(
      { op: 'generate', spec, messages: [], maxNewTokens: 4 },
      { onDelta: (t) => deltas.push(t) },
    );
    expect(r).toEqual({ text: 'Hi', outputTokens: 1, finish: 'stop' });
    expect(deltas).toEqual(['Hi']);
  });

  it('ends a call that is aborted while the AI page still starts', async () => {
    let open!: (c: Channel) => void;
    const h = new BrowserHost(() => new Promise((r) => (open = r)));
    const ac = new AbortController();
    const call = h.call({ op: 'ping' }, { signal: ac.signal });
    ac.abort(new Error('Stopped'));
    await expect(call).rejects.toThrow('Stopped');
    // The page goes on starting, and the next call uses it.
    const { ch, sent } = fakeChannel((m, emit) => emit({ id: m.id, type: 'done', result: 'pong' }));
    open(ch);
    expect(await h.call({ op: 'ping' })).toBe('pong');
    expect(sent).toHaveLength(1);
  });

  it('aborts a call (telling the worker) and fails pending calls when the page closes', async () => {
    const { ch, sent, close } = fakeChannel(() => {});
    let connects = 0;
    const host = new BrowserHost(async () => {
      connects++;
      return ch;
    });
    const ctl = new AbortController();
    const p = host.call({ op: 'embed', spec, texts: ['x'] }, { signal: ctl.signal });
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    ctl.abort();
    await expect(p).rejects.toThrow();
    expect(sent[1]?.req).toEqual({ op: 'abort', target: sent[0]?.id });

    const q = host.call({ op: 'ping' });
    await vi.waitFor(() => expect(sent).toHaveLength(3));
    close();
    await expect(q).rejects.toThrow(/stopped/);
    expect(host.open).toBe(false);
    void host.call({ op: 'ping' }).catch(() => {});
    await vi.waitFor(() => expect(connects).toBe(2));
  });
});

describe('downloads', () => {
  it('records a finished download and the error of a failed one', async () => {
    const { ch, sent } = fakeChannel((m, emit) => {
      if (m.req.op === 'unload') return emit({ id: m.id, type: 'done', result: null });
      if (m.req.op !== 'load') return;
      if (m.req.spec.model === 'bad/model')
        return emit({ id: m.id, type: 'error', message: 'nope' });
      if (m.req.spec.model === 'odd/model')
        return emit({
          id: m.id,
          type: 'error',
          message:
            "Can't create a session. ERROR_CODE: 9, ERROR_MESSAGE: Could not find an implementation for GatherBlockQuantized(1) node",
        });
      emit({ id: m.id, type: 'progress', loaded: 5, total: 10 });
      emit({ id: m.id, type: 'done', result: { bytes: 10 } });
    });
    const host = new BrowserHost(async () => ch);
    await downloadModel(spec, host);
    expect(await isDownloaded(spec)).toBe(true);
    expect((await downloadedItem.getValue())[specKey(spec)]?.bytes).toBe(10);
    expect(await downloadsItem.getValue()).toEqual({});

    const bad = specFor('bad/model', 'general', 'wasm');
    await expect(downloadModel(bad, host)).rejects.toThrow('nope');
    expect((await downloadsItem.getValue())[specKey(bad)]?.error).toBe('nope');

    // A model whose operations this device's runtime lacks: a clear message, no files kept.
    const odd = specFor('odd/model', 'general', 'wasm');
    await downloadsItem.setValue({
      ...(await downloadsItem.getValue()),
      'odd/model@fp32': { loaded: 0, total: 0, error: 'stale' },
    });
    await expect(downloadModel(odd, host)).rejects.toThrow();
    const oddKeys = Object.keys(await downloadsItem.getValue()).filter((k) => k.startsWith('odd/'));
    expect(oddKeys).toEqual([specKey(odd)]);
    expect((await downloadsItem.getValue())[specKey(odd)]?.error).toMatch(/can't run on the CPU/);
    // Its records are dropped without asking the (already ended) worker to unload it.
    expect(sent.some((m) => m.req.op === 'unload' && m.req.model === 'odd/model')).toBe(false);

    await deleteModel('Xenova/all-MiniLM-L6-v2', host);
    expect(await isDownloaded(spec)).toBe(false);
  });
});

describe('channel readiness', () => {
  it('closes a channel that never answers', async () => {
    const close = vi.fn();
    const ch: Channel = { post() {}, onEvent() {}, onClose() {}, close };
    await expect(ready(ch, 5)).rejects.toThrow('did not answer');
    expect(close).toHaveBeenCalledOnce();
  });
});
