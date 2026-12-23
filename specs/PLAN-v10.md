# Ghostify v10: Plan

Spec: `specs/SPEC-v10.md`. Tasks: `specs/TASKS-v10.md`. No feedgrab change and no Dexie change.

## Phase 46: a feed's own button and tray (v9.1.0)
| Module | Change |
|---|---|
| `src/store/feed-key.ts` (new) | `feedKey(siteId, feedName)` (the key of 9.0's `feedVeilStyles`), `ofFeeds(map, siteId)`, `resolveScoped({ all, sites, feeds }, siteId?, feedName?)` |
| `src/store/settings.ts` | `ui.feedGhostButtons`, `ui.feedButtonStyles`, `ui.feedLabelStyles`; `uiScopes(ui)`; `placementFor`, `styleFor`, `labelFor`, `veilFor` take a feed name; `FeedLook`, `lookFor`, `feedLooksOf` |
| `src/store/actions.ts`, `src/store/preferences.ts` | `feedTrays`; `trayFor` takes a feed name; `offeredOn(actions, siteId, actionId)` |
| `src/sites/feed-settings.ts` (was `feed-veils.ts`) | `syncFeedSettings` moves or drops all of a feed's own settings |
| `src/background/handlers.ts` | an action from a page passes when `offeredOn` its site |
| `src/feed/ghost-button.ts` | `look(el)` gives the button's look on an item; one button, redrawn when the look changes |
| `src/feed/pins.ts`, `src/feed/reveal.ts`, `src/feed/label-reveal.ts` | each pin and undo button has its own look, spot and labels |
| `src/feed/runtime.ts`, `src/feed/content.ts` | `look` and `feedLooks` (by feed name) replace six options |
| `src/ui/SiteScope.tsx` | `useScope`, `ScopePicker` (site, then feed), `scopedValue`, `OwnSwitch` |
| `src/ui/AppearanceSettings.tsx`, `src/ui/*StyleCard.tsx`, `src/ui/ActionsSettings.tsx` | use them; the Veil card's own feed picker goes |

## Releases
| Tag | Contents |
|---|---|
| v9.1.0 | phase 46 |

## Decisions
- V1 (T225): v10 starts here and ships its first slice as 9.1.0, as the user chose; it closes as 10.0.0.
- V2 (T227): the background accepts an action from any tray of the item's site, not only its feed's: the feed is what the page says it is, so a stricter check would guard nothing.
- V3 (T228): the button is redrawn when the pointer reaches an item in another look, not one button per feed: only one shows at a time. An open tray that follows the pointer to another feed's item offers that feed's actions, or closes if it has none.
- V4 (T230): this replaces v9's V10: with more than the veil per feed, the feed picker sits beside the site picker and every card follows it.
- V5 (T231): the popup's page buttons and the long-press time stay the same everywhere.
- V6 (T232): checked in Chromium with the built extension on a demo page with two feeds, set up through Settings. Not checked on YouTube, which refuses requests from the build environment.
