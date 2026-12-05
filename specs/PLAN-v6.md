# Ghostify v6: Plan

Spec: `specs/SPEC-v6.md`. Tasks: `specs/TASKS-v6.md`. No feedgrab work.

## Data model (settings only, no Dexie change)
```ts
// src/store/glyph.ts: types and validation only, so content scripts stay light
const ART_IDS = ['ghost','bookmark','bookmark-eye','later','snooze','eye','inbox','folder','star',
  'heart','bolt','check','link','copy','archive','sparkle'] as const;
type Glyph =
  | { kind: 'button' }                                     // the ghost button's glyph (site look aware)
  | { kind: 'art'; id: ArtId; color?: string; face?: string }
  | { kind: 'char'; char: string; color?: string };        // one grapheme: emoji or symbol
type ButtonGlyph = Exclude<Glyph, { kind: 'button' }>;     // its colours come from the look
TopAction.glyph: Glyph; TabDef.glyph: Glyph; TabSettings.inboxGlyph: Glyph;
ButtonStyle.glyph: ButtonGlyph;                            // was 'ghost' | 'emoji'
```
- Defaults: actions Ghostify `button`, Bookmark `art:bookmark`, Bookmark only `art:bookmark-eye`, Later `art:later`, Snooze `art:snooze`, View `art:eye`, custom `button`; tabs Inbox `art:inbox`, Bookmarked `art:bookmark`, Ghostified `button`, Later `art:later`, Snoozed `art:snooze`, Viewed `art:eye`, custom `button`.
- `normalizeGlyph(v, fallback, button?)`: a known kind and art id (`button` only where allowed), `#rrggbb(aa)` colours, a `char` of one grapheme, at most 16 UTF-16 units, no control or whitespace characters; else the fallback.
- Migration in normalize: the look's `'emoji'` becomes `char 👻`, anything else `art:ghost`; an action or tab without a glyph gets its built-in default, else `button`.
- `resolveGlyph(g, look)` turns `button` into the look's glyph (a site's look on that site, the global look in the app).

## Modules
| Module | Change |
|---|---|
| `src/store/glyph.ts` | Types, `ART_IDS`, `normalizeGlyph`, `resolveGlyph` |
| `src/store/button-style.ts` | `glyph: ButtonGlyph`, migration |
| `src/store/actions.ts`, `src/store/tabs.ts` | `glyph` on built-ins and in normalize, `inboxGlyph`, `tabGlyph` |
| `src/ui/ghost-art.ts`, `src/ui/glyph-art.ts` | Drawn glyphs: `body` and `face` shapes on 24×24, with a picker label |
| `src/ui/button-look.ts` | `glyphSvg(g)`: art with optional colour overrides, a char as escaped SVG text |
| `src/feed/ghost-button.ts`, `src/feed/runtime.ts`, `src/feed/pins.ts`, `src/feed/reveal.ts` | Tray, pins and undo buttons show the action's glyph |
| `scripts/gen-glyph-names.ts`, `src/ui/glyph-names.json` | Names table: emoji (emojibase-data) and symbol blocks (UnicodeData.txt) |
| `src/ui/glyph-search.ts` | Token search over names and keywords, ranked, capped; the table loads by `import()` |
| `src/ui/GlyphPicker.tsx` | Popover: Ghostify art, Unicode search or paste, "Same as ghost button", colour overrides |
| `src/ui/ButtonStyleCard.tsx`, `src/ui/ActionsSettings.tsx`, `src/ui/TabsSettings.tsx` | Glyph pickers and previews |
| `src/ui/Glyph.tsx`, `src/ui/theme.css` | The React glyph (`currentColor` body, surface-coloured face) and `useButtonGlyph` |
| `src/ui/ActionMenu.tsx`, `src/ui/TabIcon.tsx`, `src/ui/PageCard.tsx`, `src/ui/BulkBar.tsx`, popup and tab bars | Action and tab glyphs in the app |

## Releases
| Tag | Contents |
|---|---|
| v5.6.0 | Glyph model, migration, art, `glyphSvg`; tray, pins and undo show action glyphs; the look card lists the art |
| v5.7.0 | Names table, search, `GlyphPicker`; pickers in Button look, Actions and Tabs |
| v6.0.0 | Glyphs in the app UI; docs |

## Decisions
- G1: The user's choices: the main glyph stays in the button look (per site too); each action and each tab (Inbox included) has its own glyph set in Settings → Actions and Settings → Tabs; glyphs show everywhere, the app UI included; the Unicode picker covers emoji and symbol blocks and searches by name; a glyph may set its own colours; new actions and tabs start with the ghost button's glyph.
- G2: Ghostify and Ghostified default to `button` (not `art:ghost`), so changing the main glyph changes them too; a site's look changes them on that site.
- G3: In the app, `art:ghost` keeps the coloured sticker the app already shows; other drawn glyphs use `currentColor` with a surface-coloured face, like the line icons they replace.
- G4: Pins and undo buttons show the glyph of the action that was taken, since they stand for it.
- G5: A `char` is written into page DOM (the tray's shadow root), so it is limited to one grapheme and escaped; colours are validated hex, so inline style overrides are safe.
- G6: The Show hidden undo button names the item's list, not an action, so it shows that tab's glyph (`tabGlyph`); a pin shows its action's.
