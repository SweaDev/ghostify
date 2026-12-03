# Ghostify v5: Tasks

Spec: `specs/SPEC-v5.md`. Plan: `specs/PLAN-v5.md`.

## Phase 22: Saving the open page (v4.5.0)

- [x] T100: Page fields and the offline copy setting
  Refs: specs/SPEC-v5.md L11-12; specs/PLAN-v5.md L5-14, L23
  Files: src/store/db.ts, src/store/settings.ts, src/background/guard.ts, tests/appearance-settings.test.tsx, tests/guard.test.ts
  Depends: none
  Done: items carry `page` and `siteName`; `page.captureOffline` defaults to false and survives older stored settings; `cleanDraft` keeps a valid `page` and a bounded `siteName`; tests pass.

- [x] T101: The readable article of a parsed page
  Refs: specs/PLAN-v5.md L24
  Files: src/feed/reader.ts, tests/reader.test.ts
  Depends: T100
  Done: `parseDocument` and `readable(doc, page)` give the sanitized article (or nothing) of a parsed page, and `parsePage` uses them; tests pass.

- [x] T102: `savePage`
  Refs: specs/SPEC-v5.md L9-12; specs/PLAN-v5.md L16-17, L25, L42
  Files: src/background/page.ts, src/messaging.ts, src/background/guard.ts, src/background/handlers.ts, tests/save-page.test.ts
  Depends: T101
  Done: a new page is stored in the asked list; a stored key (a feed item or an earlier save) moves instead; a snooze needs a future time and stores nothing otherwise; the article is stored only when given; a page without a site is stored with `siteId ''`; content scripts can't send it; tests pass.

- [x] T103: Docs and version 4.5.0
  Refs: specs/PLAN-v5.md L33, L43
  Files: AGENTS.md, CHANGELOG.md, README.md, package.json
  Depends: T102
  Done: AGENTS.md lists v5 as current; CHANGELOG 4.5.0 and links; README Latest; version 4.5.0; tag v4.5.0.

## Phase 23: The page card (v5.0.0)

- [x] T104: feedgrab 0.10.0
  Refs: specs/SPEC-v5.md L17-18; specs/PLAN-v5.md L22, L37, L43; feedgrab spec/TASKS-03.md T57
  Files: package.json, bun.lock
  Depends: T103; feedgrab T57 released as v0.10.0
  Done: feedgrab is installed from the v0.10.0 release tarball; `describePageItem` imports from `feedgrab/page`; tests pass.

- [x] T105: The open page as a draft
  Refs: specs/SPEC-v5.md L7, L10-11; specs/PLAN-v5.md L13-14, L26, L41-42
  Files: src/ui/page-draft.ts, src/ui/useCurrentPage.ts, tests/page-draft.test.ts
  Depends: T104
  Done: a page and a feed item with the same content give the same draft; the key is the stored item matching any id, else the first id; site and view come from the site; non-web tabs give nothing; an unreadable tab gives a title-and-URL draft; tests pass.

- [x] T106: The page card in a wider popup
  Refs: specs/SPEC-v5.md L7-9, L12-13; specs/PLAN-v5.md L27, L38
  Files: src/ui/PageCard.tsx, entrypoints/popup/App.tsx, tests/page-card.test.tsx, tests/popup.test.tsx
  Depends: T105
  Done: the card shows the page and its chip; buttons save, move and remove (with Undo); the saved list's button is filled and named after it; the checkbox follows the setting; the popup is 420 px; tests pass.

- [x] T107: Offline copy default in Settings
  Refs: specs/SPEC-v5.md L12; specs/PLAN-v5.md L28
  Files: src/ui/GeneralSettings.tsx, tests/appearance-settings.test.tsx
  Depends: T106
  Done: Settings → General toggles `page.captureOffline`; tests pass.

- [x] T108: Docs and version 5.0.0
  Refs: specs/PLAN-v5.md L34
  Files: CHANGELOG.md, README.md, package.json
  Depends: T107
  Done: CHANGELOG 5.0.0 and links; README Updates, Latest and Features; version 5.0.0; build rule 5 from a clean state; tag v5.0.0.

## Phase 24: Pages of single-page apps (v5.0.1)

- [ ] T109: feedgrab 0.11.0
  Refs: specs/PLAN-v5.md L22; feedgrab spec/TASKS-03.md T59
  Files: package.json, bun.lock
  Depends: T108; feedgrab T59 released as v0.11.0
  Done: feedgrab is installed from the v0.11.0 release tarball; tests pass. ⚠ BLOCKED: feedgrab v0.11.0 release (tag kept local; the user pushes it)

- [x] T110: Re-read a page whose head is stale
  Refs: specs/PLAN-v5.md L26; feedgrab spec/TASKS-03.md T59
  Files: src/ui/page-draft.ts, src/ui/useCurrentPage.ts, tests/page-draft.test.ts, tests/useCurrentPage.test.ts
  Depends: T109
  Done: a stale page is fetched again from the tab and the fetched page is described; the open page keeps its feed, view and article; when the fetch fails the card shows the tab's URL and title; tests pass.

- [ ] T111: Docs and version 5.0.1
  Refs: specs/PLAN-v5.md L34
  Files: CHANGELOG.md, README.md, package.json
  Depends: T110
  Done: CHANGELOG 5.0.1 and links; README Latest; version 5.0.1; build rule 5 from a clean state; tag v5.0.1.
