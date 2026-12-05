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

- [ ] T173: Preferences in the UI
  Refs: specs/SPEC-v7.md L20-21
  Files: src/ui/BackupSettings.tsx, src/ui/ResetSettings.tsx, tests/backup-settings.test.tsx, tests/reset-settings.test.tsx
  Depends: T172
  Done: Download preferences backup saves `ghostify-preferences-<time>.json` and Restore from file takes it back; the Factory reset card offers Reset preferences; tests pass.

- [ ] T174: Docs and version 7.1.0
  Refs: specs/PLAN-v7.md L45
  Files: CHANGELOG.md, README.md, AGENTS.md, package.json, scripts/release-tags.txt
  Depends: T173
  Done: CHANGELOG 7.1.0 and links; README Updates, Latest, Backups and Factory reset; AGENTS.md convention names preferences; version 7.1.0; build rule 5 from a clean state; tag v7.1.0 (listed in release-tags.txt).
