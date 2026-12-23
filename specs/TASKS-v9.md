# Ghostify v9: Tasks

Spec: `specs/SPEC-v9.md`. Plan: `specs/PLAN-v9.md`. feedgrab: `../feedgrab/spec/TASKS-05.md`.

## Phase 44: Groundwork

- [x] T214: A veil style has a mode
  Refs: specs/SPEC-v9.md L5-11; specs/PLAN-v9.md L11-12
  Files: src/store/veil-style.ts, src/sites/highlight.ts, src/ui/veil-presets.ts, src/ui/VeilStyleCard.tsx, tests/veil-style.test.ts, tests/veil-style-card.test.tsx
  Depends: none
  Done: older styles get `veil`; an unknown mode falls back; a preset keeps the mode; tests pass.

- [x] T215: A feed can have its own veil style
  Refs: specs/SPEC-v9.md L14-15; specs/PLAN-v9.md L13
  Files: src/store/settings.ts, tests/veil-style.test.ts, tests/backup.test.ts, tests/preferences.test.ts, tests/reset.test.ts, tests/appearance-settings.test.tsx
  Depends: T214
  Done: feed, then site, then all; backups, preferences and resets cover it; an older backup restores without it; tests pass.

- [x] T216: Feed names from pages
  Refs: specs/SPEC-v9.md L19; specs/PLAN-v9.md L14
  Files: src/sites/feed-name.ts, tests/feed-name.test.ts
  Depends: none
  Done: `/` → `home-feed-1`, `/explore` second feed → `explore-feed-2`; numbered across views; names already there stay; tests pass.

## Phase 45: Veil modes and named feeds (v9.0.0)

- [x] T217: feedgrab 0.15.0
  Refs: specs/PLAN-v9.md L19
  Files: package.json, bun.lock
  Depends: feedgrab T89, released
  Done: the release tarball installs; `bun run check` passes.

- [x] T218: Every stored and imported feed gets a name
  Refs: specs/SPEC-v9.md L18-20; specs/PLAN-v9.md L20
  Files: src/sites/registry.ts, src/sites/io.ts, tests/sites.test.ts, tests/builtin.test.ts
  Depends: T216, T217
  Done: existing, built-in and imported feeds are named; an update or a restore keeps a name the user gave; tests pass.

- [x] T219: Name feeds in Settings → Sites
  Refs: specs/SPEC-v9.md L18-20; specs/PLAN-v9.md L21-22
  Files: src/sites/edit.ts, src/ui/page-draft.ts, src/ui/SitesSettings.tsx, tests/edit.test.ts, tests/page-draft.test.ts, tests/sites-settings.test.tsx
  Depends: T218
  Done: each feed has a Name field and shows its name; a blank name gets the next automatic one; a selector edit keeps the name; tests pass.

- [ ] T220: Name feeds in the Grab panel
  Refs: specs/SPEC-v9.md L18-20; specs/PLAN-v9.md L23
  Files: src/grab/protocol.ts, src/grab/session.ts, src/ui/grab/FeedsStep.tsx, src/ui/grab/ContentStep.tsx, tests/grab-session.test.ts, tests/grab-view.test.tsx
  Depends: T218
  Done: new feeds start with an automatic name that can be changed and is saved; tests pass.

- [ ] T221: The page draws each feed's veil in its mode
  Refs: specs/SPEC-v9.md L5-15; specs/PLAN-v9.md L28-30
  Files: src/sites/highlight.ts, src/feed/reveal.ts, src/feed/runtime.ts, src/feed/content.ts, tests/reveal.test.ts, tests/runtime.test.ts
  Depends: T215, T217
  Done: Deep hides all of a post and Media only its media in a real browser, on pages with and without a backdrop root; one veil per post; unveiling leaves no trace; tests pass.

- [ ] T222: Choose the veil per site and per feed
  Refs: specs/SPEC-v9.md L5-14; specs/PLAN-v9.md L31
  Files: src/ui/VeilStyleCard.tsx, src/ui/AppearanceSettings.tsx, tests/veil-style-card.test.tsx, tests/appearance-settings.test.tsx
  Depends: T218, T221
  Done: a mode picker, a preview that shows each mode as on a page, and a feed picker by name; tests pass.

- [ ] T223: A feed's veil stays with its feed
  Refs: specs/SPEC-v9.md L15; specs/PLAN-v9.md L32
  Files: src/store/settings.ts, src/ui/SitesSettings.tsx, tests/veil-style.test.ts, tests/sites-settings.test.tsx
  Depends: T215, T219
  Done: an edit that changes a feed's id keeps its veil; removing the feed, page or site removes it; tests pass.

- [ ] T224: Docs and version 9.0.0
  Refs: specs/PLAN-v9.md L37
  Files: CHANGELOG.md, README.md, docs/FEATURES.md, docs/GUIDE.md, docs/images/*, AGENTS.md, package.json, scripts/release-tags.txt
  Depends: T214-T223
  Done: CHANGELOG 9.0.0; README Latest and updates; pictures retaken if the UI they show changed; build rule 5; tag v9.0.0.
