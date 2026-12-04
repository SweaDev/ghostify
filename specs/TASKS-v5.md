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

- [x] T109: feedgrab 0.11.0
  Refs: specs/PLAN-v5.md L22; feedgrab spec/TASKS-03.md T59
  Files: package.json, bun.lock
  Depends: T108; feedgrab T59 released as v0.11.0
  Done: feedgrab is installed from the v0.11.0 release tarball; tests pass.

- [x] T110: Re-read a page whose head is stale
  Refs: specs/PLAN-v5.md L26; feedgrab spec/TASKS-03.md T59
  Files: src/ui/page-draft.ts, src/ui/useCurrentPage.ts, tests/page-draft.test.ts, tests/useCurrentPage.test.ts
  Depends: T109
  Done: a stale page is fetched again from the tab and the fetched page is described; the open page keeps its feed, view and article; when the fetch fails the card shows the tab's URL and title; tests pass.

- [x] T111: Docs and version 5.0.1
  Refs: specs/PLAN-v5.md L34
  Files: CHANGELOG.md, README.md, package.json
  Depends: T110
  Done: CHANGELOG 5.0.1 and links; README Latest; version 5.0.1; build rule 5 from a clean state; tag v5.0.1.

## Phase 25: View, Viewed and link actions (v5.1.0)

- [x] T112: The Viewed list
  Refs: specs/PLAN-v5.md L46
  Files: src/store/db.ts, src/feed/reveal.ts, src/ui/empty-states.ts, src/store/rekey.ts, src/ui/ActionMenu.tsx, src/actions/atomic/add-to-tab.ts, src/ui/Dashboard.tsx, entrypoints/popup/App.tsx, tests/items.test.ts, tests/rekey.test.tsx, tests/actions/add-to-tab.test.ts, tests/dashboard.test.tsx
  Depends: T111
  Done: `viewed` is an item state with its label, empty state and merge rank; `add-to-tab` puts items in Viewed; the Ghostify page and the popup's More menu show the Viewed tab with its count; tests pass.

- [x] T113: The origin tab and the clipboard in the action context
  Refs: specs/PLAN-v5.md L48-49
  Files: src/actions/define.ts, src/actions/run.ts, src/messaging.ts, src/background/guard.ts, src/background/handlers.ts, src/background/offscreen.ts, src/ai/browser/host.ts, src/background/clipboard.ts, entrypoints/offscreen/main.ts, src/background/jobs.ts, wxt.config.ts, tests/actions/ctx.ts, tests/action-run.test.ts, tests/guard.test.ts, tests/clipboard.test.ts
  Depends: T112
  Done: steps get the sender's tab as `ctx.tabId` (a given `tabId` is ignored); `services.copy` writes the clipboard through the offscreen document on Chrome and `navigator.clipboard` elsewhere; the manifests ask for `clipboardWrite`; tests pass.

- [x] T114: Link atomic actions
  Refs: specs/PLAN-v5.md L47
  Files: src/actions/atomic/open-link.ts, src/actions/atomic/open-tab.ts, src/actions/atomic/open-window.ts, src/actions/atomic/copy-link.ts, src/actions/atomic/README.md, tests/actions/open-link.test.ts, tests/actions/open-tab.test.ts, tests/actions/open-window.test.ts, tests/actions/copy-link.test.ts
  Depends: T113
  Done: each opens or copies the item's link as its options say and does nothing without a link; the README documents `ctx.tabId` and `services.copy`; tests pass.

- [x] T115: The built-in View action
  Refs: specs/PLAN-v5.md L46, L50
  Files: src/store/actions.ts, src/ui/ActionMenu.tsx, tests/actions-settings.test.ts, tests/actions-settings-ui.test.tsx, tests/action-run.test.ts
  Depends: T114
  Done: View hides the item, adds it to Viewed and opens its link in a new tab; it is in the default tray; old settings get it back without their tray changing; tests pass.

- [x] T116: Docs and version 5.1.0
  Refs: specs/PLAN-v5.md L46-50
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T115
  Done: CHANGELOG 5.1.0 and links; README Updates and Latest; version 5.1.0; build rule 5 from a clean state; tag v5.1.0 (listed in release-tags.txt).

## Phase 26: A veil that holds its place (v5.1.1)

- [x] T117: feedgrab 0.12.0
  Refs: specs/PLAN-v5.md F15, F18; feedgrab spec/TASKS-03.md T61
  Files: package.json, bun.lock
  Depends: T116; feedgrab T61 released as v0.12.0
  Done: feedgrab is installed from the v0.12.0 release tarball; tests pass.

- [x] T118: The undo button moves into the veil
  Refs: specs/PLAN-v5.md F16, F17
  Files: src/feed/ghost-button.ts, src/feed/reveal.ts, src/feed/pins.ts, src/feed/runtime.ts, src/sites/highlight.ts, tests/reveal.test.ts, tests/runtime.test.ts
  Depends: T117
  Done: with Show hidden on, each veiled post's undo button is in its veil at the ghost button's corner and unghostifies it; a press doesn't reach the site; no page-level undo pin is left; the picker's veil is labelled and has no button; tests pass.

- [x] T119: Docs and version 5.1.1
  Refs: specs/PLAN-v5.md F15-F18
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T118
  Done: CHANGELOG 5.1.1 and links; README Latest; version 5.1.1; build rule 5 from a clean state; tag v5.1.1 (listed in release-tags.txt).

## Phase 27: The veil's look (v5.2.0)

- [x] T120: Veil style in settings
  Refs: specs/PLAN-v5.md F19
  Files: src/store/veil-style.ts, src/store/settings.ts, tests/veil-style.test.ts
  Depends: T119
  Done: `ui.veilStyle` and `ui.siteVeilStyles` are normalized (limits, bad and partial values, older settings get the default, which is today's look); `veilFor` picks a site's own look; tests pass.

- [x] T121: The page veil follows the style
  Refs: specs/PLAN-v5.md F19
  Files: src/sites/highlight.ts, src/feed/reveal.ts, src/feed/runtime.ts, src/feed/content.ts, tests/reveal.test.ts
  Depends: T120
  Done: the veil's box takes its colour, opacity, blur, saturation, border, radius and outer shadow from the site's veil style; tests pass.

- [x] T122: The Veil card in Settings → Appearance
  Refs: specs/PLAN-v5.md F19
  Files: src/ui/veil-presets.ts, src/ui/VeilStyleCard.tsx, src/ui/AppearanceSettings.tsx, tests/veil-style-card.test.tsx, tests/appearance-settings.test.tsx
  Depends: T121
  Done: the card edits every veil field with a live preview drawn with the page's CSS, applies presets, gives a site its own look and resets; the site picker lists a site's own veil; tests pass.

- [x] T123: Docs and version 5.2.0
  Refs: specs/PLAN-v5.md F19
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T122
  Done: CHANGELOG 5.2.0 and links; README Updates and Latest; version 5.2.0; build rule 5 from a clean state; tag v5.2.0 (listed in release-tags.txt).

## Phase 28: A veil that keeps the pointer (v5.2.1)

- [x] T124: feedgrab 0.13.0
  Refs: specs/PLAN-v5.md F21; feedgrab spec/TASKS-03.md T63
  Files: package.json, bun.lock
  Depends: T123; feedgrab T63 released as v0.13.0
  Done: feedgrab is installed from the v0.13.0 release tarball; tests pass.

- [x] T125: The veil blocks the pointer under Show hidden
  Refs: specs/PLAN-v5.md F21
  Files: src/feed/reveal.ts, tests/reveal.test.ts
  Depends: T124
  Done: with Show hidden on, hovering or clicking a veiled post reaches no link or handler of the post, while the undo button and the ghost button on other posts work; the picker's veil stays click-through; tests pass.

- [ ] T126: Docs and version 5.2.1
  Refs: specs/PLAN-v5.md F21
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T125
  Done: CHANGELOG 5.2.1 and links; README Latest; version 5.2.1; build rule 5 from a clean state; tag v5.2.1 (listed in release-tags.txt).
