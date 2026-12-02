# Ghostify v4: Tasks

Spec: `specs/SPEC-v4.md`. Plan: `specs/PLAN-v4.md`.

## Phase 14: Actions engine (v3.1.0)

- [x] T69: Data model v11
  Refs: specs/SPEC-v4.md L19; specs/PLAN-v4.md L5-19
  Files: src/store/db.ts, src/store/items.ts, src/store/backup.ts, src/store/rekey.ts, tests/items.test.ts, tests/backup.test.ts
  Depends: none
  Done: v11 upgrade maps hand-ghostified items to Bookmarks, marks pre-v4 snoozes and every item indexed, orders Later; `feedState` returns hidden ids and pins; `upsert` creates or patches; expired snoozes are deleted (or become hidden bookmarks with `snoozeEnd`); old backups map the same way; tests pass.

- [x] T70: Atomic action contract and registry
  Refs: specs/SPEC-v4.md L16; specs/PLAN-v4.md L22-30, L38
  Files: src/actions/define.ts, src/actions/registry.ts, tests/action-registry.test.ts
  Depends: T69
  Done: every file in `src/actions/atomic/` is loaded by id; duplicate ids and ids that differ from the file name throw; params get their defaults; tests pass.

- [x] T71: The v4 atomic actions
  Refs: specs/SPEC-v4.md L9-13, L16; specs/PLAN-v4.md L39
  Files: src/actions/atomic/hide.ts, src/actions/atomic/add-to-tab.ts, src/actions/atomic/snooze.ts, src/actions/atomic/ai-summarize.ts, src/actions/atomic/ai-index.ts, tests/actions/*.test.ts
  Depends: T70
  Done: each atomic action does its one step (AI steps are no-ops while AI is off) and has its own test file; tests pass.

- [x] T72: Top-level actions in settings
  Refs: specs/SPEC-v4.md L7-15; specs/PLAN-v4.md L31-36, L40-41
  Files: src/store/actions.ts, src/store/settings.ts, tests/actions-settings.test.ts
  Depends: T71
  Done: the five built-ins, the default tray, label style, inbox size and long press are defaults; stored values are normalized; `trayFor` resolves a site's own tray; tests pass.

- [x] T73: Runner, messages and AI through actions
  Refs: specs/SPEC-v4.md L8-13; specs/PLAN-v4.md L42-44
  Files: src/actions/run.ts, src/messaging.ts, src/background/jobs.ts, src/store/index-status.ts, src/background/guard.ts, src/background/handlers.ts, tests/action-run.test.ts, tests/guard.test.ts, tests/handlers.test.ts
  Depends: T72
  Done: steps run in order (background steps not awaited); hiding, pins, the toggle and Undo work; Ghostify and auto rules start no AI work; the backfill embeds only indexed items; content scripts may `act` only with Ghostify or their site's tray actions; tests pass.

- [x] T74: The ghost button runs Ghostify
  Refs: specs/SPEC-v4.md L7, L9; specs/PLAN-v4.md L44
  Files: src/feed/api.ts, src/feed/runtime.ts, tests/runtime.test.ts, tests/content.test.ts
  Depends: T73
  Done: a click sends `act` with Ghostify, Undo sends `undoAction`; `flush` hides only hidden ids; tests pass.

- [x] T75: Ghostify page tabs and action buttons
  Refs: specs/SPEC-v4.md L8-13; specs/PLAN-v4.md L19, L54
  Files: src/ui/ActionMenu.tsx, src/ui/ItemCard.tsx, src/ui/Dashboard.tsx, src/ui/useItems.ts, tests/dashboard.test.tsx
  Depends: T74
  Done: tabs Ghostified, Bookmarks, Later and Snoozed; each card runs the enabled actions it isn't in, plus snooze times, open and Unghostify; Bookmarks cards say whether the item is shown on the site; Back from snooze is gone; tests pass.

- [x] T76: Docs and version 3.1.0
  Refs: specs/PLAN-v4.md L60
  Files: AGENTS.md, CHANGELOG.md, README.md, package.json
  Depends: T75
  Done: AGENTS lists v4 as current; CHANGELOG 3.1.0 and links; README Updates and Latest; version 3.1.0; checks, builds and zips pass; tag v3.1.0.

## Phase 15: Action tray (v3.2.0)

- [x] T77: Long-press tray
  Refs: specs/SPEC-v4.md L7; specs/PLAN-v4.md L53, L75-76
  Files: src/ui/button-look.ts, src/feed/ghost-button.ts, tests/ghost-button.test.ts
  Depends: T76
  Done: a long press, a right-click or an arrow key opens the tray on the side away from the button's corner (flipped at the viewport edge) with labeled buttons in the button's look; the click after a long press is swallowed; Escape and an outside press close it; tests pass.

- [x] T78: Tray actions and pins
  Refs: specs/SPEC-v4.md L11; specs/PLAN-v4.md L42, L68-69, L78
  Files: src/feed/pins.ts, src/feed/runtime.ts, src/feed/content.ts, tests/runtime.test.ts
  Depends: T77
  Done: tray buttons run their action and hide or pin the item; pinned buttons show on load and follow the item; clicking one removes the bookmark; Undo restores; the runtime restarts when the tray settings change; tests pass.

- [x] T79: Docs and version 3.2.0
  Refs: specs/PLAN-v4.md L61
  Files: CHANGELOG.md, README.md, package.json
  Depends: T78
  Done: CHANGELOG 3.2.0 and links; README Updates and Latest; version 3.2.0; checks, builds and zips pass; tag v3.2.0.

## Phase 16: Inbox and bulk (v3.3.0)

- [x] T80: Inbox and Later order
  Refs: specs/SPEC-v4.md L17; specs/PLAN-v4.md L19, L54, L72
  Files: package.json, bun.lock, src/store/items.ts, src/ui/LaterList.tsx, src/ui/Dashboard.tsx, tests/items.test.ts, tests/dashboard.test.tsx
  Depends: T79
  Done: Inbox shows the next `inboxSize` Later items and the next one after acting; Later reorders by drag (and keyboard) and Move to top / bottom; tests pass.

- [x] T81: Bulk actions
  Refs: specs/SPEC-v4.md L18; specs/PLAN-v4.md L54
  Files: src/ui/BulkBar.tsx, src/ui/ItemCard.tsx, src/ui/Dashboard.tsx, tests/dashboard.test.tsx
  Depends: T80
  Done: cards can be selected (and all shown at once); the bar runs any enabled action or Unghostify on the selection, with Undo; tests pass.

- [x] T82: Docs and version 3.3.0
  Refs: specs/PLAN-v4.md L62
  Files: CHANGELOG.md, README.md, package.json
  Depends: T81
  Done: CHANGELOG 3.3.0 and links; README Updates and Latest; version 3.3.0; checks, builds and zips pass; tag v3.3.0.

## Phase 17: Settings → Actions (v4.0.0)

- [x] T83: Actions editor
  Refs: specs/SPEC-v4.md L7, L15-17; specs/PLAN-v4.md L31-41, L55
  Files: src/ui/ActionsSettings.tsx, entrypoints/options/App.tsx, tests/actions-settings-ui.test.tsx
  Depends: T82
  Done: Settings → Actions creates, edits, turns off, duplicates, resets and deletes actions; adds, orders and removes steps from the registry with their options and wait/background choice; edits the tray for all sites or per site, the label style with a preview, the inbox size and the long press; render tests pass.

- [x] T84: Atomic action guide
  Refs: specs/SPEC-v4.md L16; specs/PLAN-v4.md L38
  Files: src/actions/atomic/README.md, AGENTS.md
  Depends: T83
  Done: the guide shows how to add an atomic action and its test; AGENTS.md conventions point to it.

- [x] T85: Docs and version 4.0.0
  Refs: specs/PLAN-v4.md L63
  Files: CHANGELOG.md, README.md, package.json
  Depends: T84
  Done: CHANGELOG 4.0.0 and links; README Updates, Latest, Features (actions, tray, tabs, Inbox) and Project docs (v4 current, v3 done); version 4.0.0; build rule 5 from a clean state; tag v4.0.0.

## Phase 18: Popup tabs and show hidden (v4.1.0)

- [x] T86: Veil labels by list
  Refs: specs/PLAN-v4.md L88
  Files: src/store/items.ts, src/messaging.ts, src/feed/api.ts, src/ui/ghost-art.ts, src/sites/highlight.ts, src/feed/reveal.ts, src/feed/runtime.ts, tests/items.test.ts, tests/handlers.test.ts, tests/ghost-art.test.ts, tests/runtime.test.ts
  Depends: T85
  Done: veiled items show their list after the Ghostify glyph; tests pass.

- [x] T87: Show hidden
  Refs: specs/PLAN-v4.md L89
  Files: src/store/show-hidden.ts, src/feed/runtime.ts, src/feed/content.ts, entrypoints/popup/App.tsx, tests/show-hidden.test.ts, tests/runtime.test.ts
  Depends: T86
  Done: the popup's eye button shows every hidden item under the veil on every open page until clicked again; the button and pins still work on other items; tests pass.

- [x] T88: Popup tabs
  Refs: specs/PLAN-v4.md L90-91
  Files: src/ui/empty-states.ts, src/ui/useItemActions.ts, src/ui/Dashboard.tsx, src/ui/PopupTabs.tsx, entrypoints/popup/App.tsx, tests/popup.test.tsx
  Depends: T87
  Done: the popup shows Inbox, Bookmarked and Ghostified tabs and Later/Snoozed from More, with counts, empty states and card actions with Undo; tests pass.

- [x] T89: Docs and version 4.1.0
  Refs: specs/PLAN-v4.md L91
  Files: CHANGELOG.md, README.md, package.json
  Depends: T88
  Done: CHANGELOG 4.1.0 and links; README Updates, Latest and Features; version 4.1.0; build rule 5 from a clean state; tag v4.1.0.

## Phase 19: Readable labels, global and per site (v4.2.0)

- [x] T90: Label style model
  Refs: specs/PLAN-v4.md L94
  Files: src/store/label-style.ts, src/store/settings.ts, src/store/actions.ts, tests/label-style.test.ts, tests/actions-settings.test.ts
  Depends: T89
  Done: label styles are normalized with outline, shadow and backdrop, stored globally and per site, and carried over from Actions; tests pass.

- [x] T91: Render the label look
  Refs: specs/PLAN-v4.md L94
  Files: src/ui/button-look.ts, src/feed/content.ts, src/feed/ghost-button.ts, src/feed/pins.ts, src/feed/runtime.ts, tests/ghost-button.test.ts
  Depends: T90
  Done: tray and pin labels draw the site's outline, shadow and backdrop; tests pass.

- [x] T92: Appearance → Labels
  Refs: specs/PLAN-v4.md L93-95
  Files: src/ui/ButtonStyleCard.tsx, src/ui/label-presets.ts, src/ui/LabelStyleCard.tsx, src/ui/AppearanceSettings.tsx, src/ui/ActionsSettings.tsx, tests/appearance-settings.test.tsx, tests/actions-settings-ui.test.tsx, tests/ui.test.tsx
  Depends: T91
  Done: Appearance edits the label look from presets and fields, with previews, for all sites or one; Actions points there; tests pass.

- [x] T93: Docs and version 4.2.0
  Refs: specs/PLAN-v4.md L95
  Files: CHANGELOG.md, README.md, package.json
  Depends: T92
  Done: CHANGELOG 4.2.0 and links; README Updates, Latest and Features; version 4.2.0; build rule 5 from a clean state; tag v4.2.0.

## Phase 20: Label position (v4.3.0)

- [x] T94: Label side, distance and edge flip
  Refs: specs/PLAN-v4.md L96
  Files: src/store/label-style.ts, src/ui/button-look.ts, src/feed/ghost-button.ts, src/feed/pins.ts, src/ui/LabelStyleCard.tsx, tests/label-style.test.ts, tests/ghost-button.test.ts, tests/appearance-settings.test.tsx
  Depends: T93
  Done: labels sit above or below at the set distance, flipping at the window edge when on; Appearance → Labels sets them for all sites or one; tests pass.

- [x] T95: Docs and version 4.3.0
  Refs: specs/PLAN-v4.md L96
  Files: CHANGELOG.md, README.md, package.json
  Depends: T94
  Done: CHANGELOG 4.3.0 and links; README Updates, Latest and Features; version 4.3.0; build rule 5 from a clean state; tag v4.3.0.

## Phase 21: Close button and show-hidden undo (v4.4.0)

- [x] T96: The open tray's close button
  Refs: specs/PLAN-v4.md L97
  Files: src/ui/ghost-art.ts, src/ui/button-look.ts, src/feed/ghost-button.ts, tests/ghost-button.test.ts
  Depends: T95
  Done: an open tray's ghost button is a muted × titled "Hide actions"; closing restores the ghost; tests pass.

- [x] T97: Unghostify with Undo
  Refs: specs/PLAN-v4.md L99
  Files: src/actions/run.ts, src/background/handlers.ts, tests/action-run.test.ts
  Depends: T96
  Done: unghostify from a page can be undone within the undo window, restoring the item as it was; tests pass.

- [x] T98: Undo buttons while showing hidden
  Refs: specs/PLAN-v4.md L98-99
  Files: src/feed/pins.ts, src/feed/runtime.ts, tests/runtime.test.ts
  Depends: T97
  Done: with show hidden on, veiled items get a labelled button at the ghost button's spot that unghostifies with Undo; the ghost button skips them; tests pass.

- [ ] T99: Docs and version 4.4.0
  Refs: specs/PLAN-v4.md L99
  Files: CHANGELOG.md, README.md, package.json
  Depends: T98
  Done: CHANGELOG 4.4.0 and links; README Updates, Latest and Features; version 4.4.0; build rule 5 from a clean state; tag v4.4.0.
