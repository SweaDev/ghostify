// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const sources = ['src', 'entrypoints'].flatMap((d) =>
  readdirSync(join(ROOT, d), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.tsx?$/.test(e.name))
    .map((e) => relative(ROOT, join(e.parentPath, e.name))),
);

/** The project files each file imports; `types` keeps `import type`, which is gone at runtime. */
function importsOf(file: string, types: boolean): string[] {
  const code = readFileSync(join(ROOT, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const found = code.matchAll(
    /^(?:import|export)\s+(type\s)?(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]/gm,
  );
  return [...found].flatMap(([, type, from, lazy]) => {
    const to = from ?? lazy ?? '';
    if (type && !types) return [];
    const path = to.startsWith('@/')
      ? to.slice(2)
      : to.startsWith('.')
        ? relative(ROOT, resolve(ROOT, dirname(file), to))
        : '';
    return ['.ts', '.tsx', '/index.ts'].map((x) => path + x).filter((p) => sources.includes(p));
  });
}

const within = (dir: string) => (f: string) => f.startsWith(`src/${dir}/`);
/** Imports from files in one place to files in another, as `from → to`. */
const wrong = (from: (f: string) => boolean, to: (f: string) => boolean) =>
  sources.filter(from).flatMap((f) =>
    importsOf(f, true)
      .filter(to)
      .map((t) => `${f} → ${t}`),
  );
const outside = (dir: string) => (f: string) => f.startsWith('src/') && !within(dir)(f);

describe('layers of code (see the source map in AGENTS.md)', () => {
  it('only the UI imports the UI', () => {
    expect(wrong(outside('ui'), within('ui'))).toEqual([]);
  });

  it('only the background imports the background', () => {
    expect(wrong(outside('background'), within('background'))).toEqual([]);
  });

  it('drawing code imports only itself and the store', () => {
    const allowed = (f: string) => within('look')(f) || within('store')(f) || f === 'src/util.ts';
    expect(wrong(within('look'), (f) => !allowed(f))).toEqual([]);
  });

  it('content scripts never reach the database or the API keys', () => {
    const scripts = sources.filter((f) => /^entrypoints\/.*content\b.*\.tsx?$/.test(f));
    expect(scripts.length).toBeGreaterThan(0);
    const seen = new Set<string>();
    const queue = [...scripts];
    for (let f = queue.pop(); f; f = queue.pop()) {
      if (seen.has(f)) continue;
      seen.add(f);
      queue.push(...importsOf(f, false));
    }
    expect(seen.has('src/feed/runtime.ts')).toBe(true);
    expect([...seen].filter((f) => /store\/(db|secrets)\.ts$/.test(f))).toEqual([]);
  });
});
