# Ghostify v3: Plan

Spec: `specs/SPEC-v3.md`. Tasks: `specs/TASKS-v3.md`. No feedgrab work.

## Data model (settings only, no Dexie change)
```ts
type Glyph = 'ghost' | 'emoji';
interface Shadow { color: string; blur: number; y: number }   // color: #rrggbb or #rrggbbaa
interface ButtonStyle {
  glyph: Glyph; size: number; opacity: number; radius: number;  // 24–56 px, 0.3–1, 0–50 %
  fill: string; fill2: string; gradient: boolean; angle: number; // background
  border: string; borderWidth: number;                           // 0–4 px
  icon: string; face: string;                                    // ghost and face colors
  outer: Shadow; inner: Shadow; glow: string;
  hover: HoverMotion; click: ClickMotion; aura: boolean;         // v3.0.0
}
// Settings.ui gets buttonStyle: ButtonStyle and siteButtonStyles: Record<siteId, ButtonStyle>.
```
- Stored styles are normalized on read (`normalizeStyle`): unknown or malformed colors fall back to the default, numbers are clamped, unknown motions read as `none`. The content script writes these values into CSS, so nothing unvalidated reaches it.
- `styleFor(settings, siteId)` mirrors `placementFor`: the site's style, else the global one.

## Modules
| Module | Change |
|---|---|
| `src/ui/ghost-art.ts` | The ghost silhouette, the recolorable glyph SVG, the emoji glyph, the sticker (decorative) and the mark (`MARK_SVG`); plain strings shared by content scripts, React and the icon script. |
| `scripts/render-icon.ts`, `assets/icon.png` | `bun run icon` renders `MARK_SVG` to the 512 px base icon that `@wxt-dev/auto-icons` resizes. |
| `src/ui/GhostIcon.tsx` | `GhostIcon` (sticker) for decorative ghosts and `GhostMark` (the mark) for logos, both `<img>` of a data URL. |
| `src/store/button-style.ts` | `ButtonStyle`, `DEFAULT_BUTTON_STYLE`, `normalizeStyle`, motion keys. |
| `src/ui/button-look.ts` | `BUTTON_CSS` (the `.gb` look, driven by `--gb-*` custom properties), `styleVars(style)`, `glyphSvg(glyph)`; used by the page button and the Settings preview. |
| `src/ui/button-motion.ts` | Hover and click animation registry (label, keyframes, duration) and its CSS. |
| `src/feed/ghost-button.ts` | Takes `style`; size, look and motion come from it; the aura can be off. |
| `src/ui/SiteScope.tsx`, `ButtonStyleCard.tsx`, `button-presets.ts` | "Applies to" site picker shared with the placement card; the style editor with presets and preview. |

## Releases
| Tag | Contents |
|---|---|
| v2.1.0 | The ghost mark as the extension icon and app logo; the ghost glyph on the button and in the UI |
| v2.2.0 | Ghost button style (global and per site), presets, live preview |
| v3.0.0 | Hover and click animations (off by default), item mist toggle, docs |

## Decisions
- F1: This work doesn't fit v2 (semantic feeds), so it starts the v3 set, released in three slices; the slice that completes the spec is the major (v3.0.0), as v2.0.0 was for v2.
- F2: The mark is drawn in code (`MARK_SVG`), not kept as a hand-edited `.svg`, so the icon, the logo and the button share one silhouette. `assets/icon.png` stays the build input because `@wxt-dev/auto-icons` resizes a raster; `bun run icon` regenerates it with `sharp` (already in the tree through auto-icons, now a direct dev dependency). The Noto emoji credit leaves the README.
- F3: Logos and decorative ghosts are `<img>`s of data URLs instead of inline SVG, so the gradient and filter ids inside the art never collide between copies on one page.
- F4: Animations are off by default (the user's choice), so the button that used to rise in, float and poof now just appears and disappears. Spin-in and Poof bring back the old feel; float wasn't picked. The item mist stays on by default. Presets set only the look, never the glyph, size, opacity, animations or mist. Position and look share one "Applies to" picker, and each has its own per-site switch.
- F5: AGENTS.md keeps v3 as the current set once v3.0.0 ships, as it did for v2 (the next set marks it done); README's Project docs lists v3 as current.
- F6: `scripts/resign-history.sh` no longer names a session branch: it uses `--branch`, else the checked-out branch, else the one remote branch ahead of `main`. It reads `release-tags.txt` from that branch (not the work tree, which may be `main`), lets local `main` and the branch lag their remote or predate an earlier re-signing, and still refuses real unpushed work. Tooling only, so no version bump; the copy in feedgrab is identical.
- F7: Local `main` and the branch are checked against the remote branch, not each against its own remote: a local `main` fast-forwarded to the session branch (ahead of `origin/main`) is moved, not refused. When several remote branches are ahead of `main`, the one holding an ahead local `main` is picked.
