# Ghostify v9: Plan

Spec: `specs/SPEC-v9.md`. Tasks: `specs/TASKS-v9.md`. feedgrab work: feedgrab `spec/TASKS-05.md` (T86–T89, released as v0.15.0).

## Why text showed through
`backdrop-filter` paints a blurred copy of what is behind the veil over the original. The original is hidden only where the copy is opaque. An ancestor with `opacity`, `filter`, `mask`, `clip-path`, `will-change: opacity` or the like keeps the page's background out of the copy, so text, which has no background of its own, shows through. feedgrab 0.15's `ItemOverlay.back(true)` makes the post opaque under the veil; `filterMedia(css)` filters only its media.

## Groundwork (no feedgrab change, no Dexie change)
| Module | Change |
|---|---|
| `src/store/veil-style.ts` | `VEIL_MODES`, `VeilMode`, `VeilStyle.mode` (default `veil`; `normalizeVeil` gives it to older styles); `VeilLook` is a style without its mode |
| `src/ui/veil-presets.ts`, `src/ui/VeilStyleCard.tsx`, `src/sites/highlight.ts` | presets are `VeilLook`s: applying one keeps the mode |
| `src/store/settings.ts` | `ui.feedVeilStyles`, keyed by `feedVeilKey(siteId, feedId)` = `siteId\|feedId` (as samples are); `veilFor(s, siteId?, feedId?)`: feed, site, all |
| `src/sites/feed-name.ts` | `pageSlug(pathPattern)`, `nextFeedName(pathPattern, taken)`, `nameFeeds(pages)` |

## Named feeds (feedgrab 0.15.0)
| Module | Change |
|---|---|
| `package.json`, `bun.lock` | feedgrab 0.15.0 |
| `src/sites/registry.ts`, `src/sites/io.ts` | `ensureDefaultSites` and `parseSite` run `nameFeeds`; `refreshBuiltin` keeps names |
| `src/sites/edit.ts`, `src/ui/page-draft.ts` | a page draft's feeds have a `name`; `editPage` keeps it through an id change and names new feeds |
| `src/ui/SitesSettings.tsx` | a Name field per feed; names in the page list, the ignored-parameter editor and messages |
| `src/grab/protocol.ts`, `src/grab/session.ts`, `src/ui/grab/*` | `GrabFeed.name`, a Name field per feed; tabs, buttons and page outlines use it |

## Applying the modes
| Module | Change |
|---|---|
| `src/sites/highlight.ts` | Media Veil has no `backdrop-filter`; `mediaFilter(style)`; the CSS fallbacks come from `DEFAULT_VEIL_STYLE` |
| `src/feed/reveal.ts` | each veiled item has its own `look`; Deep calls `back(true)`, Media `filterMedia`, Shown neither |
| `src/feed/runtime.ts`, `src/feed/content.ts` | the runtime gets the site's veil and its feeds' veils, and passes each item the one of its feed |
| `src/ui/VeilStyleCard.tsx`, `src/ui/AppearanceSettings.tsx` | a mode picker, an honest preview, and a feed picker under the site picker |
| `src/ui/SitesSettings.tsx` | feed veils follow renamed feed ids and go with removed feeds, pages and sites |

## Releases
| Tag | Contents |
|---|---|
| v9.0.0 | everything above |

## Decisions
- V1 (T214): the default mode is Veil, today's look: the user's later answer ("previous veil style (default)") replaces "default all blurred".
- V2 (T214): v9's phases are 44–45 and its tasks start at T214.
- V3 (T214): no release for the groundwork: it changes nothing a user can see, so it ships in v9.0.0.
- V4 (T215): feed veils live in settings, not on the feed descriptor: looks are Ghostify's, and settings backups, preferences and resets already cover `ui`.
- V5 (T216): a new feed takes the lowest free number of its page (`home-feed-2` after `home-feed-1`), so a name is never reused while it is taken. A pattern of wildcards only (`/*`) is named `all`.
- V6 (T221): known limits: Deep Veil's backing is one flat colour, so it can differ slightly from a page with a gradient or picture behind its posts; Media Veil misses pictures set as a background in a site's stylesheet.
- V7 (T221): left as they are: a veil change restarts the page's feed runtime, each veil carries its own copy of the CSS, and the veil's corners don't follow the post's.
- V8 (T218, T223): a feed's veil is keyed by the feed's name, not its id: feeds of several pages with the same selectors share an id (dev.to's `/`, `/latest` and `/top/*`), so a veil by id would change all of them. Names are unique on a site: Settings and the Grab panel refuse one that is taken, and an import gives a duplicate the next automatic name. The veil then survives selector and path edits by itself, and only a rename moves it.
- V9 (T221): checked in Chromium with the built extension on a plain page and one with a backdrop root, and in a real Firefox window with the veil's own code: Deep hides the text and Media only the pictures in both. Firefox also blurs the text under the plain Veil there, so its preview of a see-through page shows no leak. Not checked on YouTube, which refuses requests from the build environment.
- V10 (T222): the feed picker is inside the Veil card, since only the veil can be set per feed; Deep and Media with a blur of 0 hide nothing, which the card says instead of overriding the slider.
