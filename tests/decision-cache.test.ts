import type { ClassifyRequest, ClassifyResponse } from 'feedgrab';
import { cachedClassify, DECISION_TTL } from '@/src/ai/decision-cache';
import { db } from '@/src/store/db';

const req = (...texts: string[]): ClassifyRequest =>
  ({
    criteria: ['ads'],
    items: texts.map((text, i) => ({ id: `i${i}`, text })),
  }) as ClassifyRequest;

const run = () =>
  vi.fn(
    async (r: ClassifyRequest): Promise<ClassifyResponse> => ({
      results: r.items.map((it) => ({
        id: it.id,
        exclude: it.text.includes('buy'),
        confidence: 1,
      })),
    }),
  );

beforeEach(() => db.decisions.clear());

describe('cachedClassify', () => {
  it('asks only for items it has no answer for', async () => {
    const r1 = run();
    const first = await cachedClassify('m', req('buy now', 'hello'), r1);
    expect(first.results.map((x) => x.exclude)).toEqual([true, false]);
    const r2 = run();
    const second = await cachedClassify('m', req('hello', 'new post'), r2);
    expect(r2).toHaveBeenCalledOnce();
    expect(r2.mock.calls[0]?.[0].items.map((i) => i.text)).toEqual(['new post']);
    expect(second.results.map((x) => x.id)).toEqual(['i0', 'i1']);
  });

  it('asks again for another model, other rules or an expired answer', async () => {
    await cachedClassify('m', req('hello'), run());
    for (const [model, r] of [
      ['other', req('hello')],
      ['m', { ...req('hello'), criteria: ['spam'] }],
    ] as const) {
      const again = run();
      await cachedClassify(model, r as ClassifyRequest, again);
      expect(again).toHaveBeenCalledOnce();
    }
    await db.decisions.toCollection().modify({ at: Date.now() - DECISION_TTL - 1 });
    const expired = run();
    await cachedClassify('m', req('hello'), expired);
    expect(expired).toHaveBeenCalledOnce();
  });
});
