# Ghostify v7: Plan

Spec: `specs/SPEC-v7.md`. Tasks: `specs/TASKS-v7.md`. No feedgrab work.

## Data model (no Dexie change)
```ts
// src/store/backup.ts
type BackupKind = 'data' | 'settings' | 'full';
const SETTINGS_KEYS = ['local:settings','local:sites','local:grabDock','local:showHidden','local:aiPaused'];
// data: tables items + kept. settings: tables {} + storage. full: every table but secrets and thumbs + storage.
// src/store/snapshots.ts
type SnapshotReason = 'manual' | 'before-restore' | 'before-rekey' | 'before-reset';
// src/store/reset.ts
type ResetScope = 'settings' | 'all';
```
- `storage` maps each of `SETTINGS_KEYS` to its value (`null` = unset). On restore a key the backup lacks stays as it is (older snapshots have only settings and sites); `null` removes it.
- Restore order: tables (data merge, full replace), then storage, then `ensureDefaultSites()` (built-in feeds and shipped pages of this version), then `rehomeOrphans` (items in tabs the settings lack move to Ghostified).
- `factoryReset(scope)`: `takeSnapshot('before-reset')`; `all` clears every main-database table, `settings` clears only `secrets`; removes `SETTINGS_KEYS`; `ensureDefaultSites()`; `rehomeOrphans`. The snapshots database and `local:browserModels` stay.

## Modules
| Module | Change |
|---|---|
| `src/store/backup.ts` | `settings` kind, `SETTINGS_KEYS` (prefs too), storage restore then built-in sites |
| `src/ui/BackupSettings.tsx` | Download settings backup; confirm and result texts per kind |
| `src/store/snapshots.ts` | `before-reset` reason |
| `src/store/reset.ts` | `factoryReset(scope)` |
| `src/ui/ResetSettings.tsx`, `src/ui/GeneralSettings.tsx` | Factory reset card with the two options |
| `AGENTS.md` | Convention: new settings, preferences and tables must work with backups, restore and reset |

## Releases
| Tag | Contents |
|---|---|
| v6.1.0 | Settings backups; snapshots keep preferences; restores bring built-in sites up to date |
| v7.0.0 | Factory reset (settings only, or settings and data); docs |

## Decisions
- R1: The user's choices: "settings" means sites, settings and the small preferences (Grab dock, Show hidden, AI paused), never API keys; a factory reset clears API keys in both options; a reset takes a snapshot first and keeps existing snapshots and downloaded browser models; work goes to the session branch, tags stay local in `scripts/release-tags.txt`.
- R2: A settings restore or reset that drops tabs of your own moves their items to Ghostified, as restores already did; the snapshot taken first undoes it.
- R3: Restores and resets run `ensureDefaultSites()`, so built-in sites never keep an older version's selectors; the background's `sitesItem.watch` re-registers content scripts.
- R4: v6's spec is about glyphs, so this is spec v7, released as v6.1.0 (settings backups, restore fixes) and v7.0.0 (factory reset).
- R5: A settings backup has an empty `tables` object, so the file format and `parseBackup` stay one shape for every kind.
- R6: The user's choices for v7.1: preferences as in `specs/SPEC-v7.md` L19; custom actions and tabs are matched by id on restore and reset, never added or deleted; work goes to the session branch.
- R7: `src/store/preferences.ts` holds `Preferences` (`ui`, `page`, the actions' `page`/`tray`/`siteTrays`/`inboxSize`/`longPressMs` and each action's id, label, enabled and glyph, the tabs' `popup`/`inboxGlyph` and each tab's id, label and glyph), `PREFERENCE_KEYS` (`local:grabDock`, `local:showHidden`), `pickPreferences`, `applyPreferences` (merge by id, order by the backup's, then `withDefaults` so the normalizers drop unknown ids and bad values) and `defaultPreferences`.
- R8: A preferences backup is `kind: 'preferences'` with an empty `tables`, a `preferences` object and `storage` of `PREFERENCE_KEYS`; `factoryReset('preferences')` applies `defaultPreferences` and removes `PREFERENCE_KEYS`, after a `before-reset` snapshot.
- R9: Preferences extend v7's backups and reset, so they are Phase 37 of v7 and release as v7.1.0.
- R10: The user's choices for v7.2: views Hidden, Blurred and Showing hidden as in `specs/SPEC-v7.md` L23-28; Showing hidden posts stay usable (the veil doesn't block the pointer); the header button is quiet for Hidden and filled for the others; Blurred's icon is lucide `ScanEye`; work goes to the session branch, tags stay local in `scripts/release-tags.txt`.
- R11: The view stays in `local:showHidden` (so `SETTINGS_KEYS`, `PREFERENCE_KEYS`, backups and resets are unchanged) as `'hidden' | 'blurred' | 'shown'`; `toHiddenView` reads an older boolean (`true` is Blurred). `src/store/show-hidden.ts` has `getHiddenView`, `setHiddenView` and `watchHiddenView`; the runtime's `setShowHidden` becomes `setHiddenView`.
- R12: Showing hidden is a *bare* veil (`Veil.set(items, { labelled, bare })`): no blurred box or label, only the undo slot with its icon and no label, and no pointer block. feedgrab's `overlayItem` already covers it, so feedgrab is unchanged; Phase 38 of v7 releases as v7.2.0.
- R13: The user's choices for v7.3: Queue as in `specs/SPEC-v7.md` L30-33, Inbox removed, Queued grouped by the day it was queued; work goes to the session branch, tags stay local in `scripts/release-tags.txt`. Phase 39 of v7 releases as v7.3.0.
- R14: `queued` is a built-in state (`ITEM_STATES`, first) and tab with the new drawn `queue` glyph (added last in `ART_IDS`, so the picker keeps its layout); `GhostItem.queuedAt` (no index, no Dexie change) is set by `setState`, `moveState` and `add-to-tab` when an item enters Queued and removed when it leaves; items without it (restored rows) count from `updatedAt`. `listQueued(limit)` sorts in memory.
- R15: Migration in the normalizers, so stored settings, settings backups and preferences backups all take it: `inbox` in a stored popup becomes `queued`; `inboxSize` and `inboxGlyph` are dropped (not in `Preferences` any more); a page card or tray equal to the old default order gets the new one only while the stored actions lack `queue` (settings from before 7.3), so removing Queue later sticks.
- R16: Queued is grouped only while not searching or filtering (like Later's own order); the popup lists the 50 latest queued. Rekey merges rank Queued above Later and keep `queuedAt`.
