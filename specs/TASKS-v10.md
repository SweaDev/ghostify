# Ghostify v10: Tasks

Spec: `specs/SPEC-v10.md`. Plan: `specs/PLAN-v10.md`.

## Phase 46: A feed's own button and tray (v9.1.0)

- [x] T225: A feed can have its own position, look, labels and tray
  Refs: specs/SPEC-v10.md L5-9; specs/PLAN-v10.md L8-10
  Files: src/store/feed-key.ts, src/store/settings.ts, src/store/actions.ts, src/store/preferences.ts, tests/feed-looks.test.ts, tests/veil-style.test.ts, tests/backup.test.ts, tests/preferences.test.ts, tests/reset.test.ts
  Depends: none
  Done: feed, then site, then all, for each setting; 9.0 feed veils are kept; backups, preferences and resets cover it; tests pass.

- [x] T226: A feed's own settings stay with it
  Refs: specs/SPEC-v10.md L14; specs/PLAN-v10.md L11
  Files: src/sites/feed-settings.ts, src/ui/SitesSettings.tsx, src/grab/agent.ts, tests/feed-settings.test.ts
  Depends: T225
  Done: a rename moves all of them; removing the feed, page or site drops them; tests pass.

- [x] T227: The background runs the actions of a feed's tray
  Refs: specs/SPEC-v10.md L13; specs/PLAN-v10.md L12
  Files: src/background/handlers.ts, tests/handlers.test.ts
  Depends: T225
  Done: an action only in a feed's tray runs; one in no tray of the site is refused; tests pass.

- [x] T228: The button, pins and undo buttons take a look per item
  Refs: specs/SPEC-v10.md L11-12; specs/PLAN-v10.md L13-14
  Files: src/feed/ghost-button.ts, src/feed/pins.ts, src/feed/reveal.ts, src/feed/label-reveal.ts, tests/ghost-button.test.ts, tests/reveal.test.ts, tests/label-reveal.test.ts
  Depends: none
  Done: moving between items of two looks changes position, look, labels and tray, and back; tests pass.

- [x] T229: Pages show each feed's look
  Refs: specs/SPEC-v10.md L11-12; specs/PLAN-v10.md L15
  Files: src/feed/runtime.ts, src/feed/content.ts, tests/runtime.test.ts
  Depends: T225, T228
  Done: a feed's button, pin and undo button are its own; another page's feed with the same selectors keeps the site's; tests pass.

- [x] T230: Settings → Appearance picks a feed for every card
  Refs: specs/SPEC-v10.md L6, L9; specs/PLAN-v10.md L16-17
  Files: src/ui/SiteScope.tsx, src/ui/AppearanceSettings.tsx, src/ui/ButtonStyleCard.tsx, src/ui/LabelStyleCard.tsx, src/ui/VeilStyleCard.tsx, tests/appearance-settings.test.tsx, tests/veil-style-card.test.tsx
  Depends: T225
  Done: each card gives the feed its own from its site's and takes it back; the pickers name what is own; tests pass.

- [x] T231: Settings → Actions picks a feed for the tray
  Refs: specs/SPEC-v10.md L7; specs/PLAN-v10.md L17
  Files: src/ui/ActionsSettings.tsx, tests/actions-settings-ui.test.tsx
  Depends: T230
  Done: a feed gets its own tray from its site's; deleting an action takes it out of feed trays; tests pass.

- [x] T232: Docs and version 9.1.0
  Refs: specs/PLAN-v10.md L19-22
  Files: CHANGELOG.md, README.md, docs/FEATURES.md, docs/DEVELOPMENT.md, docs/images/appearance.png, AGENTS.md, package.json, scripts/release-tags.txt
  Depends: T225-T231
  Done: CHANGELOG 9.1.0; README Latest and updates; pictures retaken if the UI they show changed; build rule 5; tag v9.1.0.

## Phase 47: Audit fixes (v9.1.1)

- [ ] T233: Only the topmost menu or dialog reacts
  Refs: specs/SPEC-v10.md L21; specs/PLAN-v10.md L35
  Files: src/ui/layers.ts, the dialogs and menus in src/ui, tests/layers.test.tsx
  Depends: none
  Done: Escape in an enlarged image leaves the viewer open; Tab stays in a dialog; tests pass.

- [ ] T234: Undo and simultaneous changes lose nothing
  Refs: specs/SPEC-v10.md L22; specs/PLAN-v10.md L36-38
  Files: src/util.ts, src/store/settings.ts, src/store/items.ts, src/sites/registry.ts, src/sites/feed-settings.ts, src/ui/useSettings.ts, tests/items.test.ts, tests/sites.test.ts
  Depends: none
  Done: the thumbnail comes back; three settings changed at once are all kept; tests pass.

- [ ] T235: Pages read in their charset and shown sanitized
  Refs: specs/SPEC-v10.md L23; specs/PLAN-v10.md L39
  Files: src/ui/reader.ts, src/ui/ReaderView.tsx, tests/reader.test.ts, tests/reader-view.test.tsx
  Depends: none
  Done: a windows-1252 page reads right; a stored form isn't shown; tests pass.

- [ ] T236: Damaged stored settings fall back
  Refs: specs/SPEC-v10.md L24; specs/PLAN-v10.md L37
  Files: src/store/settings.ts, src/store/button-style.ts, tests/settings.test.ts
  Depends: none
  Done: bad positions, sort, theme and AI settings read as defaults; tests pass.

- [ ] T237: Stopping AI works at any time
  Refs: specs/SPEC-v10.md L25; specs/PLAN-v10.md L40-41
  Files: src/ai, src/background/ai-queue.ts, src/ui/DraftInput.tsx, src/ui/ModelPicker.tsx, tests/browser-host.test.ts, tests/browser-worker.test.ts, tests/browser-provider.test.ts, tests/decision.test.ts, tests/ai-queue.test.ts, tests/models.test.tsx
  Depends: T234
  Done: a stop is heard while starting, loading, streaming and testing; tests pass.

- [ ] T238: Least rights and dependency updates
  Refs: specs/SPEC-v10.md L26; specs/PLAN-v10.md L42
  Files: src/sender.ts, entrypoints/offscreen/main.ts, wxt.config.ts, package.json, bun.lock, biome.json, tests/sender.test.ts
  Depends: none
  Done: a tab's message to the offscreen page gets no answer in the built extension; `bun audit` lists only advisories with no reachable fix.

- [ ] T239: CI rights, docs and version 9.1.1
  Refs: specs/PLAN-v10.md L43, L71-76
  Files: .github/workflows/release.yml, CHANGELOG.md, README.md, docs/DEVELOPMENT.md, AGENTS.md, package.json, scripts/release-tags.txt
  Depends: T233-T238
  Done: actionlint passes; build rule 5; tag v9.1.1.

## Phase 48: Tidying (v9.1.2)

- [ ] T240: Split the Sites settings
  Refs: specs/SPEC-v10.md L30; specs/PLAN-v10.md L48
  Files: src/ui/sites/, src/ui/useSites.ts, src/ui/SettingsApp.tsx
  Depends: T239
  Done: no module over 400 lines; the popup's bundle has no Sites page; tests pass unchanged.

- [ ] T241: Split the Ghostify page
  Refs: specs/SPEC-v10.md L30; specs/PLAN-v10.md L49
  Files: src/ui/dashboard/, src/ui/ItemList.tsx, src/ui/LaterList.tsx, src/ui/QueueList.tsx
  Depends: T239
  Done: tests pass unchanged.

- [ ] T242: Clear layers
  Refs: specs/SPEC-v10.md L31; specs/PLAN-v10.md L50-51, L55
  Files: src/look/, src/thumbs.ts, src/offscreen.ts, tests/layers-of-code.test.ts
  Depends: T240, T241
  Done: the test fails for a wrong import and passes now.

- [ ] T243: Split the Grab session
  Refs: specs/SPEC-v10.md L30; specs/PLAN-v10.md L52
  Files: src/grab/
  Depends: T239
  Done: one descriptor check per feed and refresh; tests pass unchanged.

- [ ] T244: Split the page runtime
  Refs: specs/SPEC-v10.md L30; specs/PLAN-v10.md L53
  Files: src/feed/
  Depends: T242
  Done: tests pass unchanged.

- [ ] T245: One rule per message
  Refs: specs/SPEC-v10.md L32; specs/PLAN-v10.md L54
  Files: src/background/guard.ts, tests/guard.test.ts
  Depends: T239
  Done: a message without a rule is refused, and the types ask for one; tests pass.

- [ ] T246: One helper per job
  Refs: specs/SPEC-v10.md L32; specs/PLAN-v10.md L45-55
  Files: src/ui, src/store/items.ts, src/ai, src/background/jobs.ts
  Depends: T240-T242
  Done: no copy of the listed helpers and no unused export; tests pass.

- [ ] T247: Docs and version 9.1.2
  Refs: specs/PLAN-v10.md L71-76
  Files: AGENTS.md, docs/DEVELOPMENT.md, docs/GUIDE.md, CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T240-T246
  Done: AGENTS.md has a source map and the layer rule; build rule 5; tag v9.1.2.

## Phase 49: Longer ids, Upgrades, storage (v10.0.0)

- [ ] T248: The library knows its id format
  Refs: specs/SPEC-v10.md L35-36; specs/PLAN-v10.md L60-61, L64
  Files: src/store/db.ts, src/store/id-format.ts, src/feed, src/grab, src/ui/page-draft.ts, src/store/reset.ts, tests/id-format.test.ts
  Depends: T247; feedgrab T96, T97
  Done: an old library gives short ids everywhere and works as before; a new or empty one long ids; tests pass.

- [ ] T249: Convert a library to long ids
  Refs: specs/SPEC-v10.md L37; specs/PLAN-v10.md L62-63, L65
  Files: src/store/rekey.ts, src/upgrades/, src/background/handlers.ts, tests/upgrade-ids.test.ts
  Depends: T248
  Done: posts with and without a link, marks, AI data, thumbnails and job links; a failure changes nothing; running it twice changes nothing more; open pages keep hiding; tests pass.

- [ ] T250: Backups fit either id format
  Refs: specs/SPEC-v10.md L38; specs/PLAN-v10.md L66
  Files: src/store/backup.ts, src/store/snapshots.ts, tests/backup.test.ts, tests/reset.test.ts
  Depends: T249
  Done: data backups convert both ways; a full snapshot undoes the upgrade; tests pass.

- [ ] T251: Settings → General → Upgrades
  Refs: specs/SPEC-v10.md L41; specs/PLAN-v10.md L67
  Files: src/ui/UpgradeSettings.tsx, src/ui/GeneralSettings.tsx, tests/upgrade-settings.test.tsx
  Depends: T249
  Done: the latest is open, older ones collapsed; available, done and not needed show; tests pass.

- [ ] T252: One notice about an upgrade
  Refs: specs/SPEC-v10.md L42; specs/PLAN-v10.md L68
  Files: src/feed/upgrade-notice.ts, src/background/handlers.ts, src/messaging.ts, tests/upgrade-notice.test.ts
  Depends: T251
  Done: once in total with several tabs open; none for new installs; tests pass.

- [ ] T253: Storage that stays
  Refs: specs/SPEC-v10.md L43; specs/PLAN-v10.md L67, L69
  Files: wxt.config.ts, src/ui/StorageSettings.tsx, tests/storage-settings.test.tsx
  Depends: none
  Done: the box shows use and protection; both flavors ask for `unlimitedStorage`; tests pass.

- [ ] T254: Major dependency updates
  Refs: specs/PLAN-v10.md L57-69
  Files: package.json, bun.lock
  Depends: T247
  Done: jsdom 31, auto-icons 2, Playwright 1.66, Transformers.js 4.3.2; the icons are unchanged and the in-browser AI starts in the built extension.

- [ ] T255: Docs and version 10.0.0
  Refs: specs/PLAN-v10.md L71-76
  Files: docs/FEATURES.md, docs/GUIDE.md, docs/DEVELOPMENT.md, README.md, CHANGELOG.md, AGENTS.md, docs/images, package.json, scripts/release-tags.txt
  Depends: T248-T254
  Done: needs the released feedgrab 0.16.0; build rule 5; tag v10.0.0.
