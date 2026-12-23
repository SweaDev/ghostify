# Ghostify v10: Tasks

Spec: `specs/SPEC-v10.md`. Plan: `specs/PLAN-v10.md`.

## Phase 46: A feed's own button and tray (v9.1.0)

- [ ] T225: A feed can have its own position, look, labels and tray
  Refs: specs/SPEC-v10.md L5-9; specs/PLAN-v10.md L8-10
  Files: src/store/feed-key.ts, src/store/settings.ts, src/store/actions.ts, src/store/preferences.ts, tests/feed-looks.test.ts, tests/veil-style.test.ts, tests/backup.test.ts, tests/preferences.test.ts, tests/reset.test.ts
  Depends: none
  Done: feed, then site, then all, for each setting; 9.0 feed veils are kept; backups, preferences and resets cover it; tests pass.

- [ ] T226: A feed's own settings stay with it
  Refs: specs/SPEC-v10.md L14; specs/PLAN-v10.md L11
  Files: src/sites/feed-settings.ts, src/ui/SitesSettings.tsx, src/grab/agent.ts, tests/feed-settings.test.ts
  Depends: T225
  Done: a rename moves all of them; removing the feed, page or site drops them; tests pass.

- [ ] T227: The background runs the actions of a feed's tray
  Refs: specs/SPEC-v10.md L13; specs/PLAN-v10.md L12
  Files: src/background/handlers.ts, tests/handlers.test.ts
  Depends: T225
  Done: an action only in a feed's tray runs; one in no tray of the site is refused; tests pass.

- [ ] T228: The button, pins and undo buttons take a look per item
  Refs: specs/SPEC-v10.md L11-12; specs/PLAN-v10.md L13-14
  Files: src/feed/ghost-button.ts, src/feed/pins.ts, src/feed/reveal.ts, src/feed/label-reveal.ts, tests/ghost-button.test.ts, tests/reveal.test.ts, tests/label-reveal.test.ts
  Depends: none
  Done: moving between items of two looks changes position, look, labels and tray, and back; tests pass.

- [ ] T229: Pages show each feed's look
  Refs: specs/SPEC-v10.md L11-12; specs/PLAN-v10.md L15
  Files: src/feed/runtime.ts, src/feed/content.ts, tests/runtime.test.ts
  Depends: T225, T228
  Done: a feed's button, pin and undo button are its own; another page's feed with the same selectors keeps the site's; tests pass.

- [ ] T230: Settings → Appearance picks a feed for every card
  Refs: specs/SPEC-v10.md L6, L9; specs/PLAN-v10.md L16-17
  Files: src/ui/SiteScope.tsx, src/ui/AppearanceSettings.tsx, src/ui/ButtonStyleCard.tsx, src/ui/LabelStyleCard.tsx, src/ui/VeilStyleCard.tsx, tests/appearance-settings.test.tsx, tests/veil-style-card.test.tsx
  Depends: T225
  Done: each card gives the feed its own from its site's and takes it back; the pickers name what is own; tests pass.

- [ ] T231: Settings → Actions picks a feed for the tray
  Refs: specs/SPEC-v10.md L7; specs/PLAN-v10.md L17
  Files: src/ui/ActionsSettings.tsx, tests/actions-settings-ui.test.tsx
  Depends: T230
  Done: a feed gets its own tray from its site's; deleting an action takes it out of feed trays; tests pass.

- [ ] T232: Docs and version 9.1.0
  Refs: specs/PLAN-v10.md L19-22
  Files: CHANGELOG.md, README.md, docs/FEATURES.md, docs/DEVELOPMENT.md, docs/images/appearance.png, AGENTS.md, package.json, scripts/release-tags.txt
  Depends: T225-T231
  Done: CHANGELOG 9.1.0; README Latest and updates; pictures retaken if the UI they show changed; build rule 5; tag v9.1.0.
