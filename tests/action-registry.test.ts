import { defineAtomic } from '@/src/actions/define';
import { ATOMIC_ACTIONS, buildRegistry, paramsFor } from '@/src/actions/registry';

const atom = (id: string) => defineAtomic({ id, label: id, description: '', run: async () => {} });

describe('atomic action registry', () => {
  it('loads modules by id', () => {
    const r = buildRegistry({
      './atomic/a.ts': { default: atom('a') },
      './atomic/b.ts': { default: atom('b') },
    });
    expect([...r.keys()]).toEqual(['a', 'b']);
  });

  it('rejects ids that differ from the file name, duplicates and empty modules', () => {
    expect(() => buildRegistry({ './atomic/a.ts': { default: atom('b') } })).toThrow(/file name/);
    expect(() =>
      buildRegistry({
        './atomic/a.ts': { default: atom('a') },
        './x/a.ts': { default: atom('a') },
      }),
    ).toThrow(/Duplicate/);
    expect(() => buildRegistry({ './atomic/a.ts': {} })).toThrow(/no atomic action/);
  });

  it('loads every file in src/actions/atomic', () => {
    for (const id of ['hide', 'add-to-tab', 'snooze', 'ai-summarize', 'ai-index'])
      expect(ATOMIC_ACTIONS.get(id)?.id).toBe(id);
  });

  it('fills options with defaults, clamps numbers and rejects unknown choices', () => {
    const a = defineAtomic({
      ...atom('p'),
      params: {
        n: { type: 'number', label: 'N', default: 3, min: 1, max: 10 },
        s: {
          type: 'select',
          label: 'S',
          default: 'x',
          options: [
            { value: 'x', label: 'X' },
            { value: 'y', label: 'Y' },
          ],
        },
        t: { type: 'text', label: 'T', default: '' },
      },
    });
    expect(paramsFor(a)).toEqual({ n: 3, s: 'x', t: '' });
    expect(paramsFor(a, { n: 99, s: 'y', t: 'hi' })).toEqual({ n: 10, s: 'y', t: 'hi' });
    expect(paramsFor(a, { n: 'nope', s: 'z', t: 4 })).toEqual({ n: 3, s: 'x', t: '' });
  });
});
