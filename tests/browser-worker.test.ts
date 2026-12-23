import type { Spec } from '@/src/ai/browser/catalog';
import { specFor } from '@/src/ai/browser/catalog';
import type { HostEnvelope, HostEvent } from '@/src/ai/browser/protocol';

const run = vi.fn();
let loaded!: (pipe: unknown) => void;
vi.mock('@huggingface/transformers', () => ({
  env: { backends: { onnx: {} }, fetch: globalThis.fetch },
  pipeline: () => new Promise((r) => (loaded = r)),
  TextStreamer: class {},
  InterruptableStoppingCriteria: class {
    interrupted = false;
    interrupt() {
      this.interrupted = true;
    }
  },
}));

it('a stop that comes while the model loads ends the reply without running the model', async () => {
  const events: HostEvent[] = [];
  vi.stubGlobal('postMessage', (e: HostEvent) => events.push(e));
  await import('@/src/ai/browser/worker');
  const send = (m: HostEnvelope) =>
    (globalThis.onmessage as unknown as (e: { data: HostEnvelope }) => Promise<void>)({ data: m });
  const spec: Spec = specFor('HuggingFaceTB/SmolLM2-360M-Instruct', 'general', 'wasm');
  const reply = send({ id: 'g', req: { op: 'generate', spec, messages: [], maxNewTokens: 5 } });
  await send({ id: 'x', req: { op: 'abort', target: 'g' } });
  loaded(run);
  await reply;
  expect(run).not.toHaveBeenCalled();
  expect(events.find((e) => e.id === 'g')).toMatchObject({
    type: 'done',
    result: { text: '', finish: 'interrupted' },
  });
  vi.unstubAllGlobals();
});
