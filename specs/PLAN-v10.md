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

## Phase 47: audit fixes (v9.1.1)
| Module | Change |
|---|---|
| `src/ui/layers.ts` (was `useDismiss.ts`, `useDialogFocus.ts`) | a stack of open layers with one key listener; `useDismiss`, `useDialog`, `useFocusIn` |
| `src/util.ts` | `serializer(name)` (Web Locks where there are any, so it holds across pages), `abortable(promise, signal)` |
| `src/store/settings.ts`, `src/sites/registry.ts` | `updateSettings(change)`, `changeSites(change)`; `withDefaults` checks positions, sort, theme and AI settings |
| `src/store/items.ts` | a snapshot holds the thumbnail |
| `src/ui/reader.ts`, `src/ui/ReaderView.tsx` | `decodePage(bytes, contentType)`; sanitized when shown |
| `src/ai/browser/{host,worker,provider}.ts`, `src/ai/{check,decision,catalog}.ts`, `src/background/ai-queue.ts` | aborts are heard while starting, loading and streaming; a failed capability lookup isn't kept |
| `src/ui/DraftInput.tsx` | a field saved on Enter or when it is left |
| `src/sender.ts`, `entrypoints/offscreen/main.ts`, `wxt.config.ts` | `fromBackground(sender)`; `form-action 'none'` |
| `.github/workflows/release.yml` | `build` (read) uploads the zips, `publish` (write) releases them without a checkout |

## Phase 48: tidying (v9.1.2)
| Module | Change |
|---|---|
| `src/ui/sites/` (was `SitesSettings.tsx`), `src/ui/useSites.ts` | list, site page, page form, field editors and restore dialog; the hook on its own |
| `src/ui/dashboard/` (was `Dashboard.tsx`) | header, activity drawer, viewer page, `useFeedItems`, `useSelection`; one type for the lists' settings |
| `src/look/` | the button, veil, glyph and motion drawing that pages and Settings share |
| `src/thumbs.ts`, `src/offscreen.ts` | out of `src/background/` |
| `src/grab/` | naming and content description out of `session.ts`; one check per feed and refresh |
| `src/feed/` | hidden posts out of `runtime.ts`; the picking flag out of `reveal.ts` |
| `src/background/guard.ts` | one rule per message; a message without one is refused |
| `tests/layers-of-code.test.ts` | the import rules |

## Phase 49: longer ids, Upgrades, storage (v10.0.0)
| Module | Change |
|---|---|
| `src/store/db.ts` | table `meta` (`key`, `value`): `idFormat` (`short` or `long`) and what each upgrade recorded |
| `src/store/id-format.ts` | the library's format (missing: `short` when it holds posts, else `long`), and the id a post has under it |
| `src/store/rekey.ts` | the move of one post to another key, shared by the query-parameter update and the upgrade |
| `src/upgrades/` | `index.ts` (the list, newest first), `10.0.0.ts` (`needed`, `run`) |
| `src/feed/runtime.ts`, `src/ui/page-draft.ts`, `src/grab/` | feedgrab's `shortIds` while the library is `short` |
| `src/background/handlers.ts` | a post saved under its short id is found by the start of its long one, and moved |
| `src/store/backup.ts` | the format of a backup's posts; data backups convert, full snapshots bring theirs |
| `src/ui/UpgradeSettings.tsx`, `src/ui/StorageSettings.tsx` | the two boxes |
| `src/feed/upgrade-notice.ts` | the notice, claimed once through the background |
| `wxt.config.ts` | `unlimitedStorage` |

## Releases of phases 47–49
| Tag | Contents |
|---|---|
| v9.1.1 | phase 47 |
| v9.1.2 | phase 48 |
| v10.0.0 | phase 49; needs feedgrab 0.16.0 |

## Decisions of phases 47–49
- V7 (T234): writes to one stored value go through Web Locks, not only a promise chain: the popup, Settings and the Ghostify page can each change it at the same moment.
- V8 (T238): no `base-uri` in the extension pages' policy, though planned: it also blocks the `<base>` of the document a fetched page is parsed into, and with it every relative link. DOMPurify removes `<base>` from what is shown.
- V9 (T237): the Ollama URL and typed model ids share one field that saves when it is left. A stored URL that isn't http(s) reads as the default.
- V10 (T241): a deleted file and the one that replaces it are one commit, so a move reads as a move.
- V11 (T243): the selected feed is still read twice on the content step, because feedgrab's `describeFeed` reads it itself; every other use shares one check per command (it was three on the feeds step).
- V12 (T246): exports that only their own file uses stay: none is dead code, and dropping the word `export` from 24 files would only be noise.
- V13 (T248): pages always send long ids, and the store finds a post under either. The planned `shortIds` in the runtime, the page card and the Grab panel isn't needed, open pages don't restart after the upgrade, and an old library behaves as before because its posts are still found and saved under short ids. feedgrab keeps `shortIds` for other hosts.
- V14 (T249): the upgrade runs in the background, so closing Settings doesn't stop it, with AI jobs held back meanwhile. A key from before it (an AI job, an open viewer) still finds its post. It leaves a post's change time alone, since the user changed nothing and backups compare by it.
- V15 (T249): 10,000 posts with 2,000 articles and 5,000 embeddings took 12 s in Chromium, the snapshot included. Rows move in chunks of 200 within one transaction.
- V16 (T252): the notice waits until a page is looked at, so a background tab can't use it up. New installs are recorded as noticed, so it doesn't show once they have posts.
- V17 (T253): Chromium 158 refuses `unlimitedStorage` as an optional permission although its docs allow it, so it is asked for at install. `navigator.storage.persisted()` is false there even with the permission, so on Chrome the box goes by the permission.
