# Ghostify v8: Tasks

Spec: `specs/SPEC-v8.md`. Plan: `specs/PLAN-v8.md`. feedgrab: `../feedgrab/spec/TASKS-04.md`.

## Phase 40: Fixes (v7.3.1)

- [x] T183: AI pause follows restores and resets
  Refs: specs/SPEC-v8.md L6; specs/PLAN-v8.md L8
  Files: src/background/ai-queue.ts, tests/ai-queue.test.ts
  Depends: none
  Done: setting `aiPaused` from elsewhere pauses or resumes the queue; no `isPaused`; tests pass.

- [x] T184: Regenerate says why
  Refs: specs/SPEC-v8.md L7; specs/PLAN-v8.md L9
  Files: src/background/handlers.ts, src/ui/Dashboard.tsx, tests/handlers.test.ts
  Depends: none
  Done: `enrich` rejects with the model's reason; the Dashboard toasts it; tests pass.

- [x] T185: Leaving a site shows its posts; no hidden post slips through
  Refs: specs/SPEC-v8.md L8-9; specs/PLAN-v8.md L10
  Files: src/feed/runtime.ts, tests/runtime.test.ts
  Depends: none
  Done: disposing a runtime with no active profile restores hidden posts; a failed `isGhosted` batch is retried; tests pass.

- [x] T186: The Grab panel never disappears
  Refs: specs/SPEC-v8.md L10; specs/PLAN-v8.md L11
  Files: src/background/handlers.ts, src/grab/agent.ts, tests/grab-agent.test.ts
  Depends: none
  Done: the dock hides only after the window opened; a stale token rejects; tests pass.

- [x] T187: The page card always loads, also on www. hosts
  Refs: specs/SPEC-v8.md L11; specs/PLAN-v8.md L12
  Files: src/ui/page-draft.ts, src/ui/useCurrentPage.ts, tests/page-draft.test.ts
  Depends: none
  Done: a `www.` page of a bare-host site gets the feed's role and ids; a throwing read falls back to the tab's page; tests pass.

- [x] T188: Sites never overwrite each other
  Refs: specs/SPEC-v8.md L12; specs/PLAN-v8.md L13
  Files: src/sites/picker.ts, src/sites/registry.ts, src/sites/registration.ts, src/ui/useSettings.ts, tests/sites.test.ts, tests/registration.test.ts
  Depends: none
  Done: colliding ids get a suffix; concurrent `sync` calls run one after another; writes re-read first; tests pass.

- [x] T189: No leaks or silent failures
  Refs: specs/PLAN-v8.md L14-15
  Files: src/ai/browser/host.ts, src/actions/run.ts, entrypoints/background.ts, src/ui/CurrentSite.tsx, src/ui/Dashboard.tsx, tests/actions-run.test.ts
  Depends: T184
  Done: timed-out ports disconnect; old undos are pruned; rejections are caught and shown where the user waits; tests pass.

- [x] T190: The page can't unveil hidden posts
  Refs: specs/SPEC-v8.md L15; specs/PLAN-v8.md L16
  Files: src/feed/reveal.ts, tests/reveal.test.ts
  Depends: none
  Done: setting the attribute or dispatching the event from the page changes nothing; the picker still unveils; tests pass.

- [x] T191: Restores are exact
  Refs: specs/SPEC-v8.md L13; specs/PLAN-v8.md L17
  Files: src/store/backup.ts, tests/backup.test.ts
  Depends: none
  Done: a full restore removes orphan thumbs; a backup with a newer `dbVersion` is refused; tests pass.

- [x] T192: The Grab panel's Advanced sections are a preference
  Refs: specs/SPEC-v8.md L14; specs/PLAN-v8.md L18
  Files: src/store/preferences.ts, src/store/backup.ts, src/ui/grab/bits.tsx, tests/preferences.test.ts, tests/backup.test.ts, tests/reset.test.ts
  Depends: T191
  Done: open sections live in `local:grabAdvanced`; preference and settings backups, restores and resets cover it; tests pass.

- [x] T193: Docs and version 7.3.1
  Refs: specs/PLAN-v8.md L46
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T183-T192
  Done: CHANGELOG 7.3.1 and links; README Latest; version 7.3.1; tag v7.3.1 (listed in release-tags.txt).

## Phase 41: Tidy (v7.3.2)

- [x] T194: Entrypoints only mount; the reader leaves the feed folder
  Refs: specs/SPEC-v8.md L18; specs/PLAN-v8.md L21
  Files: src/ui/SettingsApp.tsx, src/ui/PopupApp.tsx, entrypoints/options/App.tsx, entrypoints/popup/App.tsx, src/ui/reader.ts, src/feed/reader.ts, importers and tests
  Depends: T193
  Done: the options and popup entrypoints mount a `src/ui` component; nothing under `src/feed` imports the database; tests pass.

- [x] T195: One helper per job
  Refs: specs/PLAN-v8.md L22
  Files: src/util.ts, tests/util.test.ts, the modules that had copies
  Depends: T194
  Done: one `isRecord`, `bareHost`, `safeUrl` and `sleep`; `browser` from `wxt/browser`; tests pass.

- [x] T196: Field selectors through feedgrab
  Refs: specs/PLAN-v8.md L23
  Files: src/grab/session.ts, tests/grab-session.test.ts
  Depends: T193
  Done: XPath and `:scope` field selectors read their value in the Grab panel; tests pass.

- [x] T197: Small snapshots
  Refs: specs/SPEC-v8.md L19; specs/PLAN-v8.md L24
  Files: src/store/backup.ts, tests/backup.test.ts
  Depends: T193
  Done: snapshots hold no `aiJobs` or `decisions`; restoring one keeps the current ones; tests pass.

- [x] T198: Tests for untested modules, names that match
  Refs: specs/PLAN-v8.md L25
  Files: tests/sanitize.test.ts, tests/decision-cache.test.ts, tests/dock.test.ts, renamed test files
  Depends: T195
  Done: the new tests pass; every test file is named after its module.

- [x] T199: The proxy-only plugin fails loudly
  Refs: specs/PLAN-v8.md L26
  Files: build/feedgrab-proxy-only.ts
  Depends: T193
  Done: a build where the plugin replaced nothing fails; builds pass.

- [x] T200: Release workflow on the right toolchain
  Refs: specs/SPEC-v8.md L20; specs/PLAN-v8.md L27
  Files: .github/workflows/release.yml
  Depends: T193
  Done: setup-node 24, pinned Bun, `bun run zip*`, tag = version, `contents: write` only on the release job.

- [x] T201: Docs and version 7.3.2
  Refs: specs/PLAN-v8.md L47
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T194-T200
  Done: CHANGELOG 7.3.2 and links; README Latest; version 7.3.2; tag v7.3.2.

## Phase 42: Presentable (v7.4.0)

- [x] T202: No challenge text
  Refs: specs/SPEC-v8.md L23; specs/PLAN-v8.md L30
  Files: submission/POST.md
  Depends: T201
  Done: POST.md is gone, the PNGs stay; no challenge text outside CHANGELOG.

- [x] T203: Fresh screenshots
  Refs: specs/SPEC-v8.md L24; specs/PLAN-v8.md L31
  Files: scripts/screenshots.ts, package.json, docs/images/*.png
  Depends: T201
  Done: `bun run screenshots` writes the feed, popup, Queued, detail (dark) and appearance pictures; checked by eye.

- [x] T204: A README that invites, with docs/
  Refs: specs/SPEC-v8.md L24-25; specs/PLAN-v8.md L32
  Files: README.md, docs/FEATURES.md, docs/GUIDE.md, docs/DEVELOPMENT.md
  Depends: T202, T203
  Done: a short README with pictures, install, quick start, privacy and AI, updates and feedgrab; the rest in docs/; every relative link resolves.

- [x] T205: AGENTS.md conventions
  Refs: specs/PLAN-v8.md L33
  Files: AGENTS.md
  Depends: T204
  Done: commit prefixes, tick message, `--playwright`, tag = version, every script, README shape; shared sections match feedgrab's.

- [x] T206: Docs and version 7.4.0
  Refs: specs/PLAN-v8.md L48
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T202-T205
  Done: CHANGELOG 7.4.0 and links; README Latest; version 7.4.0; build rule 5 from a clean state; tag v7.4.0.

## Phase 43: Built on feedgrab 0.14 (v8.0.0)

- [ ] T207: feedgrab 0.14 and its www. host match ⚠ BLOCKED: feedgrab v0.14.2 must be released on GitHub (v0.14.1 failed its Firefox e2e; push feedgrab main and the v0.14.2 tag); this session pushes only the session branch. T208–T213 wait on it.
  Refs: specs/SPEC-v8.md L27-28; specs/PLAN-v8.md L36
  Files: package.json, bun.lock, src/sites/model.ts, src/sites/picker.ts, src/ui/page-draft.ts, tests
  Depends: T206; feedgrab T74 (released in v0.14.x)
  Done: the tarball is installed; no `www.` rewrites; tests pass.

- [ ] T208: Item ids from `itemIdFor`
  Refs: specs/PLAN-v8.md L37
  Files: src/store/rekey.ts, src/sites/links.ts, tests/rekey.test.tsx
  Depends: T207; feedgrab T75
  Done: rekey and links use `itemIdFor`; tests pass.

- [ ] T209: Kinds, provider labels and the overlay attribute from feedgrab
  Refs: specs/PLAN-v8.md L38
  Files: src/background/guard.ts, src/ui/reader.ts, src/ui/viewers/MediaView.tsx, src/feed/anchor.ts
  Depends: T207; feedgrab T76
  Done: no copied lists or provider names; tests pass.

- [ ] T210: AI requests from pages are validated
  Refs: specs/PLAN-v8.md L39
  Files: src/background/guard.ts, tests/guard.test.ts
  Depends: T207; feedgrab T77
  Done: a malformed `llm` message is refused before it reaches a model; tests pass.

- [ ] T211: The proxy-only build from feedgrab
  Refs: specs/PLAN-v8.md L40
  Files: wxt.config.ts, build/feedgrab-proxy-only.ts
  Depends: T207; feedgrab T78
  Done: content-script bundles have no AI SDK; the plugin is gone; builds pass.

- [ ] T212: Providers and errors from feedgrab
  Refs: specs/PLAN-v8.md L41
  Files: src/ai/models.ts, src/background/handlers.ts
  Depends: T207
  Done: no copied provider factories or base URLs; errors checked with `instanceof FeedgrabError`; tests pass.

- [ ] T213: Docs and version 8.0.0
  Refs: specs/PLAN-v8.md L49
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T207-T212
  Done: CHANGELOG 8.0.0 ("Uses feedgrab 0.14.x"); README Latest; version 8.0.0; build rule 5; tag v8.0.0.
