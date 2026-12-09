# Ghostify v7: Tasks

Spec: `specs/SPEC-v7.md`. Plan: `specs/PLAN-v7.md`.

## Phase 35: Settings backups and restore (v6.1.0)

- [x] T165: Settings backups in the store
  Refs: specs/SPEC-v7.md L7-8; specs/PLAN-v7.md L5-17, L23, L37-41
  Files: src/store/backup.ts, tests/backup.test.ts
  Depends: none
  Done: `createBackup('settings')` holds `SETTINGS_KEYS` and no tables; full backups hold the preferences too; restores write storage (missing keys stay, `null` removes), then refresh built-in sites, then rehome orphans; every kind survives a JSON file round trip through `restoreBackup`; tests pass.

- [x] T166: Settings backup in the UI
  Refs: specs/SPEC-v7.md L7-8; specs/PLAN-v7.md L24
  Files: src/ui/BackupSettings.tsx, tests/backup-settings.test.tsx
  Depends: T165
  Done: Download settings backup saves `ghostify-settings-<time>.json`; Restore from file takes data, settings and snapshot files with a confirm text per kind; tests pass.

- [x] T167: Docs and version 6.1.0
  Refs: specs/PLAN-v7.md L33
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt, AGENTS.md
  Depends: T166
  Done: CHANGELOG 6.1.0 and links; README Updates and Latest; AGENTS.md lists v7 as current; version 6.1.0; build rule 5 from a clean state; tag v6.1.0 (listed in release-tags.txt).

## Phase 36: Factory reset (v7.0.0)

- [x] T168: Factory reset in the store
  Refs: specs/SPEC-v7.md L9-13; specs/PLAN-v7.md L12, L14, L18, L25-26, L37-38
  Files: src/store/snapshots.ts, src/store/reset.ts, tests/reset.test.ts
  Depends: T167
  Done: `factoryReset('settings')` clears settings, sites, preferences and API keys and keeps items; `factoryReset('all')` also clears every main-database table; both take a `before-reset` snapshot first and keep snapshots and downloaded models; tests pass.

- [x] T169: Factory reset in the UI
  Refs: specs/SPEC-v7.md L9-13; specs/PLAN-v7.md L27
  Files: src/ui/ResetSettings.tsx, src/ui/GeneralSettings.tsx, src/ui/BackupSettings.tsx, tests/reset-settings.test.tsx
  Depends: T168
  Done: Settings → General has a Factory reset card with Settings only and Settings + data, each behind a confirm; the snapshot list names "Before a factory reset"; tests pass.

- [x] T170: Docs and version 7.0.0
  Refs: specs/PLAN-v7.md L28, L34
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt, AGENTS.md
  Depends: T169
  Done: CHANGELOG 7.0.0 and links; README Updates and Latest; AGENTS.md convention that new settings, preferences and tables work with backups, restore and factory reset; version 7.0.0; build rule 5 from a clean state; tag v7.0.0 (listed in release-tags.txt).

## Phase 37: Preferences (v7.1.0)

- [x] T171: The preferences model
  Refs: specs/SPEC-v7.md L19-21; specs/PLAN-v7.md L42-43
  Files: src/store/preferences.ts, tests/preferences.test.ts
  Depends: T170
  Done: `pickPreferences` and `applyPreferences` round-trip preferences; applying leaves AI settings, sites and action steps alone, matches actions and tabs by id and adds none; `defaultPreferences` keeps custom names with the ghost button's glyph; tests pass.

- [x] T172: Preferences backups and reset in the store
  Refs: specs/SPEC-v7.md L20-21; specs/PLAN-v7.md L44
  Files: src/store/backup.ts, src/store/reset.ts, tests/backup.test.ts, tests/reset.test.ts
  Depends: T171
  Done: `createBackup('preferences')` holds only preferences and `PREFERENCE_KEYS`; restoring one (from a JSON file too) changes only preferences; `factoryReset('preferences')` resets only preferences after a snapshot; tests pass.

- [x] T173: Preferences in the UI
  Refs: specs/SPEC-v7.md L20-21
  Files: src/ui/BackupSettings.tsx, src/ui/ResetSettings.tsx, tests/backup-settings.test.tsx, tests/reset-settings.test.tsx
  Depends: T172
  Done: Download preferences backup saves `ghostify-preferences-<time>.json` and Restore from file takes it back; the Factory reset card offers Reset preferences; tests pass.

- [x] T174: Docs and version 7.1.0
  Refs: specs/PLAN-v7.md L45
  Files: CHANGELOG.md, README.md, AGENTS.md, package.json, scripts/release-tags.txt
  Depends: T173
  Done: CHANGELOG 7.1.0 and links; README Updates, Latest, Backups and Factory reset; AGENTS.md convention names preferences; version 7.1.0; build rule 5 from a clean state; tag v7.1.0 (listed in release-tags.txt).

## Phase 38: Hidden posts view (v7.2.0)

- [x] T175: The hidden view in the store
  Refs: specs/SPEC-v7.md L23-28; specs/PLAN-v7.md L46-47
  Files: src/store/show-hidden.ts, tests/show-hidden.test.ts, tests/backup.test.ts
  Depends: T174
  Done: `getHiddenView` is `'hidden'` by default and round-trips `'blurred'` and `'shown'`; an older `true` reads as `'blurred'` and `false` as `'hidden'`; settings and preferences backups keep the view and an older backup's `true` restores as Blurred; tests pass.

- [x] T176: Three views on the page
  Refs: specs/SPEC-v7.md L24-27; specs/PLAN-v7.md L46-48
  Files: src/feed/reveal.ts, src/feed/runtime.ts, src/feed/content.ts, tests/reveal.test.ts, tests/runtime.test.ts
  Depends: T175
  Done: Blurred works as Show hidden did; Showing hidden shows hidden posts with no blurred box or label and without blocking the pointer, each with its list's icon that unghostifies it; switching views redraws in place; the content script follows `watchHiddenView`; tests pass.

- [x] T177: The hidden view menu in the popup
  Refs: specs/SPEC-v7.md L24-28; specs/PLAN-v7.md L46
  Files: src/ui/HiddenViewMenu.tsx, entrypoints/popup/App.tsx, src/ui/VeilStyleCard.tsx, src/ui/ShowHiddenButton.tsx, tests/hidden-view-menu.test.tsx, tests/popup.test.tsx, tests/show-hidden-button.test.tsx
  Depends: T176
  Done: The header button shows the view's icon and label (filled for Blurred and Showing hidden) and opens a menu of the three views, each with icon, label and hint, as radio menu items with arrow keys and Escape; picking one saves it; `ShowHiddenButton` and its test are gone; tests pass.

- [x] T178: Docs and version 7.2.0
  Refs: specs/PLAN-v7.md L46-48
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T177
  Done: CHANGELOG 7.2.0 and links; README Updates, Latest and the Show hidden texts name the three views; version 7.2.0; build rule 5 from a clean state; tag v7.2.0 (listed in release-tags.txt).

## Phase 39: Queue (v7.3.0)

- [ ] T179: Queued items in the store
  Refs: specs/SPEC-v7.md L30-33; specs/PLAN-v7.md L49-52
  Files: src/store/db.ts, src/store/items.ts, src/actions/atomic/add-to-tab.ts, src/actions/atomic/snooze.ts, src/store/rekey.ts, tests/items.test.ts, tests/actions/add-to-tab.test.ts, tests/actions/snooze.test.ts, tests/rekey.test.tsx
  Depends: T178
  Done: `queued` is a built-in state; entering it stamps `queuedAt`, leaving clears it; `listQueued` lists the latest queued first; rekey merges keep it; tests pass.

- [ ] T180: The Queue action and Queued tab in settings, Inbox gone
  Refs: specs/SPEC-v7.md L31-32; specs/PLAN-v7.md L50-51
  Files: src/store/glyph.ts, src/ui/glyph-art.ts, src/store/tabs.ts, src/store/actions.ts, src/store/preferences.ts, tests/tabs.test.ts, tests/actions-settings.test.ts, tests/preferences.test.ts
  Depends: T179
  Done: Queue hides into Queued with AI steps; defaults are Queue, Bookmark, Ghostify, Later, Snooze and a popup of Queued, Bookmarked, Ghostified, Later, Snoozed; a stored `inbox` becomes `queued`, `inboxSize` and `inboxGlyph` are dropped, the old default order gets Queue once; tests pass.

- [ ] T181: The Queued tab, grouped by day
  Refs: specs/SPEC-v7.md L31-33; specs/PLAN-v7.md L52
  Files: src/ui/queue-days.ts, src/ui/ItemList.tsx, src/ui/QueueList.tsx, src/ui/empty-states.ts, src/ui/ActionMenu.tsx, src/ui/useItemActions.tsx, src/ui/Dashboard.tsx, entrypoints/popup/App.tsx, src/ui/ActionsSettings.tsx, src/ui/TabsSettings.tsx, entrypoints/options/App.tsx, tests/queue-days.test.ts, tests/dashboard.test.tsx, tests/popup.test.tsx, tests/empty-states.test.ts, tests/actions-settings-ui.test.tsx, tests/tabs-settings.test.tsx, tests/page-card.test.tsx
  Depends: T180
  Done: The Ghostify page and the popup open on Queued, grouped by day with Today always shown ("Nothing queued today." when empty) and other days only with items; search and filters list matches without days; no Inbox anywhere in the UI; tests pass.

- [ ] T182: Docs and version 7.3.0
  Refs: specs/PLAN-v7.md L49
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T181
  Done: CHANGELOG 7.3.0 and links; README Updates, Latest and the Queue, Queued and Inbox texts; version 7.3.0; build rule 5 from a clean state; tag v7.3.0 (listed in release-tags.txt).
