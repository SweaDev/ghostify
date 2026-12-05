# Ghostify v6: Tasks

Spec: `specs/SPEC-v6.md`. Plan: `specs/PLAN-v6.md`.

## Phase 32: A glyph per action on pages (v5.6.0)

- [x] T146: Glyph model
  Refs: specs/PLAN-v6.md L5-21, L26, L51
  Files: src/store/glyph.ts, tests/glyph.test.ts
  Depends: none
  Done: `normalizeGlyph` keeps valid art, char and `button` glyphs and their colours, refuses `button` where not allowed, unknown art, bad colours, several graphemes and control or blank chars; `resolveGlyph` turns `button` into the look's glyph; tests pass.

- [x] T147: The look's glyph
  Refs: specs/PLAN-v6.md L16, L20, L27
  Files: src/store/button-style.ts, src/ui/button-look.ts, src/ui/ghost-art.ts, src/ui/ButtonStyleCard.tsx, tests/button-style.test.ts, tests/ghost-button.test.ts, tests/appearance-settings.test.tsx
  Depends: T146
  Done: `ButtonStyle.glyph` is a `ButtonGlyph`; stored `'ghost'` and `'emoji'` (global and per site) migrate; the button and previews render it; the look card's select offers the ghost and 👻; tests pass.

- [x] T148: Action and tab glyphs
  Refs: specs/PLAN-v6.md L15, L18, L20, L28, L48
  Files: src/store/actions.ts, src/store/tabs.ts, tests/actions-settings.test.ts, tests/tabs.test.ts
  Depends: T146
  Done: built-in actions and tabs (Inbox too) have the default glyphs; a stored glyph is kept, a missing one gets the default, a custom action or a new tab gets `button`; tests pass.

- [x] T149: Ghostify's drawn glyphs
  Refs: specs/SPEC-v6.md L11; specs/PLAN-v6.md L8-9, L29
  Files: src/ui/ghost-art.ts, src/ui/glyph-art.ts, tests/glyph-art.test.ts
  Depends: T146
  Done: every art id has a label and body shapes (face details where it has them); the ghost is unchanged; bookmark-eye is the bookmark with an eye at its top right; a contact sheet looks right at 24–56 px on light, dark and photo backdrops; tests pass.

- [x] T150: Any glyph as SVG
  Refs: specs/PLAN-v6.md L30, L52
  Files: src/ui/button-look.ts, tests/button-look.test.ts
  Depends: T147, T149
  Done: `glyphSvg` draws any art with optional colour overrides and a char as escaped text in the Ghost colour; tests pass.

- [x] T151: Tray buttons show their action's glyph
  Refs: specs/SPEC-v6.md L7-9; specs/PLAN-v6.md L31, L48
  Files: src/feed/ghost-button.ts, src/feed/runtime.ts, tests/ghost-button.test.ts, tests/runtime.test.ts
  Depends: T148, T150
  Done: each tray button draws its action's glyph, `button` follows the site's look, the main button keeps the look's glyph and the × still shows while the tray is open; tests pass.

- [x] T152: Pins and undo buttons show the action's glyph
  Refs: specs/PLAN-v6.md L31, L50
  Files: src/feed/pins.ts, src/feed/reveal.ts, src/feed/runtime.ts, tests/pins.test.ts, tests/reveal.test.ts
  Depends: T151
  Done: a pin and an undo button draw the glyph of the action that was taken; tests pass.

- [x] T153: Previews of the tray in Settings
  Refs: specs/PLAN-v6.md L35
  Files: src/ui/ActionsSettings.tsx, src/ui/ButtonStyleCard.tsx, tests/actions-settings-ui.test.tsx, tests/appearance-settings.test.tsx
  Depends: T151
  Done: the tray preview draws each action's glyph; the look card's select lists the drawn glyphs; tests pass.

- [x] T154: Docs and version 5.6.0
  Refs: specs/PLAN-v6.md L42
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T152, T153
  Done: CHANGELOG 5.6.0 and links; README Updates and Latest; version 5.6.0; build rule 5 from a clean state; tag v5.6.0 (listed in release-tags.txt).

## Phase 33: Picking glyphs (v5.7.0)

- [x] T155: Names table
  Refs: specs/SPEC-v6.md L12; specs/PLAN-v6.md L32
  Files: scripts/gen-glyph-names.ts, src/ui/glyph-names.json, package.json, bun.lock
  Depends: T154
  Done: `bun run gen:glyphs` writes a compact table of emoji (names and keywords) and symbol-block characters (names); the table is committed.

- [x] T156: Glyph search
  Refs: specs/PLAN-v6.md L33
  Files: src/ui/glyph-search.ts, tests/glyph-search.test.ts
  Depends: T155
  Done: every word of a query must match a name or keyword; exact, then prefix, then contains matches; results are capped; "eye" finds 👁 and "right arrow" finds →; tests pass.

- [x] T157: Glyph picker
  Refs: specs/SPEC-v6.md L11-13; specs/PLAN-v6.md L34
  Files: src/ui/GlyphPicker.tsx, tests/glyph-picker.test.tsx
  Depends: T156
  Done: a drawn glyph, "Same as ghost button" (where allowed), a searched or pasted character can be picked; colours can be set and reset; it works by keyboard and closes on Escape or outside clicks; tests pass.

- [x] T158: The main glyph in the look card
  Refs: specs/SPEC-v6.md L8; specs/PLAN-v6.md L35
  Files: src/ui/ButtonStyleCard.tsx, tests/appearance-settings.test.tsx
  Depends: T157
  Done: the look card picks any drawn or Unicode glyph (no "Same as ghost button" or colours); Face is off for a char; tests pass.

- [x] T159: Action glyphs in Settings → Actions
  Refs: specs/SPEC-v6.md L9; specs/PLAN-v6.md L35
  Files: src/ui/ActionsSettings.tsx, tests/actions-settings-ui.test.tsx
  Depends: T157
  Done: each action's glyph can be picked and its colours set; the previews follow; tests pass.

- [x] T160: Tab glyphs in Settings → Tabs
  Refs: specs/SPEC-v6.md L10; specs/PLAN-v6.md L35
  Files: src/ui/TabsSettings.tsx, tests/tabs-settings.test.tsx
  Depends: T157
  Done: each tab's glyph, Inbox's too, can be picked; tests pass.

- [x] T161: Docs and version 5.7.0
  Refs: specs/PLAN-v6.md L43
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt
  Depends: T158, T159, T160
  Done: CHANGELOG 5.7.0 and links; README Updates and Latest; version 5.7.0; build rule 5 from a clean state; tag v5.7.0 (listed in release-tags.txt).

## Phase 34: Glyphs in the app (v6.0.0)

- [x] T162: The React glyph
  Refs: specs/PLAN-v6.md L36, L49
  Files: src/ui/Glyph.tsx, src/ui/theme.css, tests/glyph-component.test.tsx
  Depends: T161
  Done: `Glyph` draws any glyph at the given size in `currentColor`, the ghost as the sticker, `button` as the global look's glyph; tests pass.

- [x] T163: Action and tab glyphs in the app
  Refs: specs/SPEC-v6.md L14; specs/PLAN-v6.md L37
  Files: src/ui/ActionMenu.tsx, src/ui/TabIcon.tsx (removed), src/ui/PageCard.tsx, src/ui/BulkBar.tsx, src/ui/ActionsSettings.tsx, src/ui/TabsSettings.tsx, src/ui/PopupTabs.tsx, src/ui/Tabs.tsx, src/ui/Dashboard.tsx, entrypoints/popup/App.tsx, tests/page-card.test.tsx, tests/tabs-settings.test.tsx
  Depends: T162
  Done: action menus, the page card, the bulk bar, Settings lists and the tab bars show the action's or tab's glyph; tests pass.

- [x] T164: Docs and version 6.0.0
  Refs: specs/PLAN-v6.md L44
  Files: CHANGELOG.md, README.md, package.json, scripts/release-tags.txt, AGENTS.md
  Depends: T163
  Done: CHANGELOG 6.0.0 and links; README Updates and Latest; version 6.0.0; build rule 5 from a clean state; tag v6.0.0 (listed in release-tags.txt).
