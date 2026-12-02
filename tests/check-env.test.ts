import { readFileSync } from 'node:fs';
import { problems, satisfies } from '@/scripts/check-env.mjs';

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const engines = json('package.json').engines as { node: string; bun: string };

describe('check-env', () => {
  it('checks versions against ^ and >= ranges joined by ||', () => {
    const range = '^22.22.2 || ^24.15.0 || >=26.0.0';
    expect(satisfies('22.14.0', range)).toBe(false);
    expect(satisfies('22.22.2', range)).toBe(true);
    expect(satisfies('23.11.0', range)).toBe(false);
    expect(satisfies('24.14.9', range)).toBe(false);
    expect(satisfies('24.15.0', range)).toBe(true);
    expect(satisfies('v26.0.0', range)).toBe(true);
    expect(satisfies('1.3.4', '>=1.3.0')).toBe(true);
  });

  it('explains a Node that is too old and a Bun that is too old', () => {
    expect(problems(engines, { node: '22.23.5', bun: '1.4.4' })).toEqual([]);
    const [node, bun] = problems(engines, { node: '22.14.0', bun: '1.2.0' });
    expect(node).toContain('Node 22.14.0');
    expect(node).toContain('Vitest and WXT run on the node on your PATH');
    expect(bun).toContain('bun upgrade');
    // Without bun on PATH only Node is checked.
    expect(problems(engines, { node: '24.15.0' })).toEqual([]);
  });

  it("asks for at least the Node that jsdom (the tests' DOM) needs", () => {
    const jsdom = json('node_modules/jsdom/package.json').engines.node as string;
    for (let major = 18; major <= 30; major++)
      for (let minor = 0; minor <= 30; minor++)
        for (const patch of [0, 2, 9]) {
          const v = `${major}.${minor}.${patch}`;
          if (satisfies(v, engines.node)) expect(satisfies(v, jsdom), v).toBe(true);
        }
  });
});
