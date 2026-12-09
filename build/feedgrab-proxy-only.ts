import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

const FEEDGRAB_CHUNK = /[\\/]feedgrab[\\/]dist[\\/]chunk-[^\\/]+\.js$/;

/**
 * feedgrab lazily imports its AI SDK model runner for `LanguageModel` backends. Ghostify only
 * passes proxy backends to feedgrab core (models run via `feedgrab/llm` in the background), so
 * the runner is replaced with a stub to keep `ai` out of content-script bundles. A build that
 * loads feedgrab's chunks but finds no runner to replace fails, so a feedgrab release that
 * renames it can't silently put the AI SDK back into content scripts.
 */
export function feedgrabProxyOnly(): Plugin {
  let seen = 0;
  let replaced = 0;
  return {
    name: 'ghostify:feedgrab-proxy-only',
    enforce: 'pre',
    buildStart() {
      seen = 0;
      replaced = 0;
    },
    load(id) {
      if (!FEEDGRAB_CHUNK.test(id)) return null;
      seen++;
      const code = readFileSync(id, 'utf8');
      if (!/as runModel\b/.test(code)) return null;
      replaced++;
      return `export function runModel() { throw new Error('LLM_MODEL_UNSUPPORTED_IN_BUNDLE'); }`;
    },
    buildEnd(err) {
      if (!err && seen > 0 && replaced === 0)
        this.error(
          "feedgrab-proxy-only: loaded feedgrab's chunks but found no runModel to stub; update build/feedgrab-proxy-only.ts for this feedgrab release",
        );
    },
  };
}
