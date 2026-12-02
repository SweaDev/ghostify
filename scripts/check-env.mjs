// Checks the tools the scripts need against package.json `engines`, before anything else runs.
// Bun installs packages and runs the scripts, but Vitest and WXT start with `#!/usr/bin/env node`,
// so they run on the `node` on your PATH: the same `node` that runs this file.
// Plain ESM without dependencies, so it runs (and explains) even on a Node that is too old.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const parse = (v) => v.replace(/^v/, '').split(/[.+-]/).slice(0, 3).map(Number);
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** Whether `version` (x.y.z) is in `range`: `^x.y.z` and `>=x.y.z` parts joined by `||`. */
export function satisfies(version, range) {
  const v = parse(version);
  return range.split('||').some((part) => {
    const p = part.trim();
    if (p.startsWith('>=')) return cmp(v, parse(p.slice(2))) >= 0;
    if (p.startsWith('^')) {
      const min = parse(p.slice(1));
      return v[0] === min[0] && cmp(v, min) >= 0;
    }
    throw new Error(`check-env: unsupported range "${p}"`);
  });
}

/** The problems with these versions against `engines` (empty when all is fine). */
export function problems(engines, versions) {
  const out = [];
  if (engines.node && !satisfies(versions.node, engines.node))
    out.push(
      `Node ${versions.node} is too old or unsupported: needs ${engines.node} (jsdom and undici in the tests).\n` +
        '  Bun runs the scripts, but Vitest and WXT run on the node on your PATH.\n' +
        '  Upgrade Node, e.g. `nvm install 24` or `fnm install 24`.',
    );
  if (engines.bun && versions.bun && !satisfies(versions.bun, engines.bun))
    out.push(`Bun ${versions.bun} is too old: needs ${engines.bun}. Run \`bun upgrade\`.`);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const bun = spawnSync('bun', ['--version'], { encoding: 'utf8' });
  const found = problems(pkg.engines ?? {}, {
    node: process.versions.node,
    bun: bun.status === 0 ? bun.stdout.trim() : undefined,
  });
  if (found.length) {
    for (const p of found) console.error(`check-env: ${p}`);
    process.exit(1);
  }
}
