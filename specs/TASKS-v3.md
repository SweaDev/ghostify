# Ghostify v3: Tasks

Spec: `specs/SPEC-v3.md`. Plan: `specs/PLAN-v3.md`.

## Phase 11: The ghost mark (v2.1.0)

- [x] T59: Ghost art and the extension icon
  Refs: specs/SPEC-v3.md L7-8; specs/PLAN-v3.md L25-27, L42-43
  Files: src/ui/ghost-art.ts, scripts/render-icon.ts, package.json, bun.lock, assets/icon.png, tests/ghost-art.test.ts
  Depends: none
  Done: `bun run icon` writes a 512 px `assets/icon.png` from `MARK_SVG`; the build's `icons/*.png` show the mark; the glyph and sticker share `GHOST_BODY`; tests pass.

- [x] T60: The mark and glyph in the UI
  Refs: specs/SPEC-v3.md L7-8; specs/PLAN-v3.md L27, L31, L44
  Files: src/ui/GhostIcon.tsx, entrypoints/popup/App.tsx, entrypoints/options/App.tsx, src/ui/Dashboard.tsx, src/ui/GeneralSettings.tsx, src/ui/grab/GrabApp.tsx, src/ui/grab/GrabView.tsx, src/feed/ghost-button.ts, src/ui/AppearanceSettings.tsx, tests/ui.test.tsx
  Depends: T59
  Done: logos show `GhostMark`, decorative ghosts the sticker, and the page's ghost button the white ghost glyph; no emoji font is needed for any of them; `bun run check` passes.

- [x] T61: Docs and version 2.1.0
  Refs: specs/PLAN-v3.md L37
  Files: CHANGELOG.md, README.md, package.json
  Depends: T60
  Done: CHANGELOG 2.1.0 and links; README Updates, Latest and icon credit; version 2.1.0; checks, builds and zips pass; tag v2.1.0.

## Phase 12: Ghost button style (v2.2.0)

- [x] T62: Button style model
  Refs: specs/SPEC-v3.md L9-17; specs/PLAN-v3.md L5-20, L28
  Files: src/store/button-style.ts, src/store/settings.ts, tests/button-style.test.ts
  Depends: T61
  Done: `withDefaults` fills `buttonStyle` and normalizes `siteButtonStyles`; malformed colors and out-of-range numbers are corrected; `styleFor` prefers a site's style; tests pass.

- [x] T63: Styled ghost button
  Refs: specs/SPEC-v3.md L9-15; specs/PLAN-v3.md L29, L31
  Files: src/ui/button-look.ts, src/feed/ghost-button.ts, src/feed/runtime.ts, src/feed/content.ts, tests/ghost-button.test.ts
  Depends: T62
  Done: the button takes its size, background, border, colors, shadows, glow and glyph from the site's style; placement uses the style's size; a style change restarts the runtime; tests pass.

- [x] T64: Style editor with presets and preview
  Refs: specs/SPEC-v3.md L9-17; specs/PLAN-v3.md L32
  Files: src/ui/button-presets.ts, src/ui/SiteScope.tsx, src/ui/ColorField.tsx, src/ui/ButtonStyleCard.tsx, src/ui/AppearanceSettings.tsx, tests/appearance-settings.test.tsx
  Depends: T63
  Done: Settings → Appearance edits the global and per-site style, applies presets, previews on light, dark and photo backgrounds, and resets; the placement card shares the site picker; render tests pass.

- [x] T65: Docs and version 2.2.0
  Refs: specs/PLAN-v3.md L38
  Files: CHANGELOG.md, README.md, package.json
  Depends: T64
  Done: CHANGELOG 2.2.0 and links; README Updates and Latest; version 2.2.0; checks, builds and zips pass; tag v2.2.0.

## Phase 13: Motion (v3.0.0)

- [x] T66: Animation registry and mist toggle
  Refs: specs/SPEC-v3.md L18; specs/PLAN-v3.md L15, L19, L30-31
  Files: src/store/button-style.ts, src/ui/button-motion.ts, src/ui/button-look.ts, src/feed/ghost-button.ts, tests/button-style.test.ts, tests/ghost-button.test.ts
  Depends: T65
  Done: Pulse glow and Spin-in (hover), Poof and Squash (click) come from a registry; all are off by default; with the mist off the item is neither highlighted nor faded; reduced motion turns every animation off; tests pass.

- [x] T67: Motion controls in the editor
  Refs: specs/SPEC-v3.md L18; specs/PLAN-v3.md L32
  Files: src/ui/ButtonStyleCard.tsx, tests/appearance-settings.test.tsx
  Depends: T66
  Done: Motion section picks the hover and click animations and toggles the item mist; the preview plays them; render tests pass.

- [x] T68: Docs and version 3.0.0
  Refs: specs/PLAN-v3.md L39
  Files: CHANGELOG.md, README.md, package.json
  Depends: T67
  Done: CHANGELOG 3.0.0 and links; README Updates, Latest, the ghost button section and Project docs (v3 current, v2 done); version 3.0.0; build rule 5 from a clean state; tag v3.0.0.
