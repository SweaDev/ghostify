# Ghostify v8: Plan

Spec: `specs/SPEC-v8.md`. Tasks: `specs/TASKS-v8.md`. feedgrab work: feedgrab `spec/TASKS-04.md` (T65–T84; Ghostify needs T74–T78, released as v0.14.x).

## Fixes (v7.3.1, no Dexie change)
| Module | Change |
|---|---|
| `src/background/ai-queue.ts` | `initQueue` watches `aiPaused`: pause stops as `pauseAll` does, resume pumps; `isPaused` (unused) goes |
| `src/background/handlers.ts`, `src/ui/Dashboard.tsx` | `enrich` rethrows the explicit-request error; the Dashboard toasts it |
| `src/feed/runtime.ts` | `dispose` restores hidden items when no profile stays active; `flush` re-queues its batch after a failed `isGhosted` |
| `src/grab/agent.ts`, `src/background/handlers.ts` | pop-out hides the dock only after the window opened; a token mismatch is an error |
| `src/ui/useCurrentPage.ts`, `src/ui/page-draft.ts` | catch → `tabPage`; favicon respects `live`; profiles of a bare host apply on `www.` (as `sites/model.ts`) |
| `src/sites/picker.ts`, `src/sites/registry.ts`, `src/sites/registration.ts`, `src/ui/useSettings.ts` | unique site ids; `sync` chained; `saveSite`/`saveSettings` re-read before writing |
| `src/ai/browser/host.ts`, `src/actions/run.ts` | disconnect a timed-out port; prune undos older than `UNDO_MS` |
| `entrypoints/background.ts`, `src/ui/CurrentSite.tsx`, `src/ui/Dashboard.tsx` | catch rejections, toast where the user waits |
| `src/feed/reveal.ts` | the picking flag lives in the content script; the page's `<html>` can't set it |
| `src/store/backup.ts` | full restore deletes thumbs without an item; `parseBackup` refuses `dbVersion > db.verno` |
| `src/ui/grab/bits.tsx`, `src/store/preferences.ts`, `src/store/backup.ts` | `local:grabAdvanced` (open sections) in `PREFERENCE_KEYS` and `SETTINGS_KEYS` |

## Tidy (v7.3.2)
- `entrypoints/options/App.tsx` → `src/ui/SettingsApp.tsx`; `entrypoints/popup/App.tsx` → `src/ui/PopupApp.tsx`; `src/feed/reader.ts` → `src/ui/reader.ts`.
- `src/util.ts`: `isRecord` (plain objects; arrays where a caller needs them stay explicit), `bareHost`, `safeUrl`, `sleep`. `browser` from `wxt/browser` everywhere.
- `src/grab/session.ts` evaluates field selectors with feedgrab `matchSelector`.
- `src/store/backup.ts`: `aiJobs` and `decisions` join `SKIPPED` for snapshots.
- Tests: `sanitize`, `decision-cache`, `dock` (`clampSize`), `registration`; test files renamed to `<module>.test.ts`.
- `build/feedgrab-proxy-only.ts` fails the build when it replaced nothing.
- `.github/workflows/release.yml`: `actions/setup-node` (24), pinned Bun, `bun run zip*`, tag = `package.json` version, `contents: write` only for the release job.

## Presentable (v7.4.0)
- `submission/POST.md` goes; its PNGs stay.
- `scripts/screenshots.ts` (`bun run screenshots`): builds Chrome, loads it with CDP `Extensions.loadUnpacked`, serves a synthetic feed at `https://dev.to/`, seeds items, saves `docs/images/*.png` at 2×.
- `README.md` short; `docs/FEATURES.md`, `docs/GUIDE.md`, `docs/DEVELOPMENT.md` take the rest.
- `AGENTS.md`: conventional commit prefixes, tick message, `--playwright`, tag = version, all scripts, README shape.

## feedgrab 0.14 (v8.0.0)
- Install the v0.14.x tarball. `sites/model.ts`, `sites/picker.ts`, `ui/page-draft.ts` drop their `www.` rewrites (T74).
- `store/rekey.ts`, `sites/links.ts` use `itemIdFor` (T75).
- `background/guard.ts`, `feed/reader.ts` (now `ui/reader.ts`), `ui/viewers/MediaView.tsx`, `feed/anchor.ts` use `CONTENT_KINDS`, `MEDIA_KINDS`, `providerLabel`, `FILE_PROVIDER`, `OVERLAY_ATTR` (T76).
- `background/guard.ts` validates `llm` messages with `parseLlmRequest` (T77).
- `wxt.config.ts` sets the `feedgrab-proxy-only` condition; `build/feedgrab-proxy-only.ts` goes (T78).
- `ai/models.ts` uses `allProviders` and `DEFAULT_BASE_URLS`; `background/handlers.ts` checks `instanceof FeedgrabError`.

## Releases
| Tag | Contents |
|---|---|
| v7.3.1 | Fixes |
| v7.3.2 | Tidy |
| v7.4.0 | Presentable docs and screenshots |
| v8.0.0 | feedgrab 0.14 |

## Decisions
- R1: The user's choices for v8: an audit of both repos becomes this spec set and feedgrab's 04, then is implemented; `submission/POST.md` goes and its PNGs stay (the published post loads them from `main`); dev.to stays the built-in site; both READMEs get short and inviting, with detail in `docs/` and fresh screenshots; work goes to the session branch, tags stay local in `scripts/release-tags.txt`.
- R2: v8 starts after v7.3.0 (Phase 39, T179–T182), so its phases are 40–43 and its tasks start at T183.
- R3 (T185): `FeedRuntime.dispose({ restore })` restores hidden posts; the content script passes `restore` when `resolveProfile` finds no profile for the new page, so SPA moves within a feed don't flash hidden posts. A failed `isGhosted` re-queues its batch up to 5 times (0.5 s, doubling), not when the extension context is gone.
- R4 (T188): settings pages save per top-level key (`mergeSettings`) over the latest stored settings; site writes and registration syncs run in a promise chain each.
- R5 (T190): the picking flag is a `WeakSet<Document>` on the content scripts' shared isolated-world `globalThis` (`Symbol.for('ghostify.picking')`); the DOM event only asks listeners to look again, so neither the old `<html>` attribute nor a page-fired event changes it.
- R6 (T197): snapshots are full backups without `aiJobs` (a log) and `decisions` (a cache); a full restore clears and refills those only when the backup holds them, so restoring a snapshot keeps the current log and cache, while a full backup file still replaces them.
- R7 (T198): `content.test.ts` tests `src/background/jobs.ts` (enrich, digest, ask), so it becomes `jobs.test.ts` rather than `ai-content.test.ts`; `ui.test.tsx` → `format.test.ts`, `save-page.test.ts` → `page.test.ts`. Component tests keep their kebab-case names (`page-card`, `tabs-settings`). `sanitize` is tested under jsdom (DOMPurify does nothing under happy-dom).
- R8: v7.4.1 is a CI-only patch at the user's request: the release workflow moves to Node 24 actions (checkout and setup-node v7), so its release run has no Node 20 deprecation warning. It has no task and no README Updates line.
- R9 (T208): `planRekey` takes an item's new id from `itemIdFor` (its feed's descriptor and the site's ignored params) and keeps `canonicalUrl` for the new stored link, which it needs too; its own copy of the params precedence (`rulesFor`) goes. `sites/links.ts` `withIgnore` stays: it builds the descriptor's `permalinkIgnore` that feedgrab reads, and computes no id.
