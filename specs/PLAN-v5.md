# Ghostify v5: Plan

Spec: `specs/SPEC-v5.md`. Tasks: `specs/TASKS-v5.md`. feedgrab work: feedgrab T57 (`describePageItem`, v0.10.0).

## Data model (Dexie v11, no schema change)
```ts
interface GhostItem {            // v4 fields, plus (not indexed):
  page?: 'item' | 'feed' | 'page'; // saved from the popup; feedgrab's role for the page
  siteName?: string;             // the page's site name (og:site_name)
}
interface Settings { page: { captureOffline: boolean } } // default false
```
- A page is a `GhostDraft` made by `extractItem` from `describePageItem(...).content`, so pages and feed items share title, excerpt and image rules. `html` stays unset; an offline copy goes to `db.contents`.
- Key: the stored item matching any of `ids` (`${host}:${id}`), else `${host}:${ids[0]}`. `siteId` is the site's id (or `''` without one), `view` the site's current view (or `any`).

## Messages
- `savePage({ draft, keys, state, snoozeUntil?, article? })` (extension pages only): moves the first stored key to `state`, else stores the draft and moves it, makes its thumbnail, and writes `article` to `db.contents` (sanitized) when given. Returns the item.

## Modules
| Module | Change |
|---|---|
| `package.json`, `bun.lock` | feedgrab 0.10.0 |
| `src/store/db.ts`, `src/store/settings.ts`, `src/background/guard.ts` | `page`, `siteName`, `page.captureOffline`; `cleanDraft` keeps them |
| `src/feed/reader.ts` | `readable(doc, page)`: the sanitized article of a parsed page, shared by `parsePage` and the popup |
| `src/messaging.ts`, `src/background/page.ts`, `src/background/handlers.ts` | `savePage` |
| `src/ui/page-draft.ts`, `src/ui/useCurrentPage.ts` | Read the open tab (`scripting.executeScript`, 5 MB cap), `describePageItem`, the draft, the stored item |
| `src/ui/PageCard.tsx`, `entrypoints/popup/App.tsx` | The card (option C, labelled buttons), popup 420 px |
| `src/ui/GeneralSettings.tsx` | Offline copy default |

## Releases
| Tag | Contents |
|---|---|
| v4.5.0 | Data model, settings, `savePage` (works on feedgrab 0.9.0) |
| v5.0.0 | feedgrab 0.10.0, page card, popup width, settings toggle, docs |

## Decisions
- F1: Keeping the open page is new work after v4, so it starts the v5 set. Telling a feed page from an item page and computing a feed's item id for a URL is feed semantics, so it is feedgrab T57 (`describePageItem`, in `feedgrab/page`); reading the tab, storing and the card are Ghostify's.
- F2: Popup option C with labelled buttons (user's choice among three mockups); the popup grows from 360 to 420 px so "Bookmarked" fits beside its icon (user's choice).
- F3: A feed page is saved as a page; pages of any site can be saved; Ghostify keeps the tab open; a page and its feed item share one record (user's choices).
- F4: Only metadata by default; the card's "Offline copy" checkbox also keeps the article read from the live tab, and its default is a setting (user's choice).
- F5: The popup reads the tab with `scripting.executeScript` (activeTab, already granted when the popup opens) and serializes `documentElement.outerHTML`, capped at 5 MB like a fetched page, then parses it in the popup. The live DOM keeps logged-in and script-rendered content that a refetch would miss, and no script of Ghostify's runs in the page beyond the serialization.
- F6: `savePage` runs in the background (thumbnails, one writer), and is not open to content scripts. A page whose tab can't be read (store pages, PDFs in the viewer) is saved from the tab's title and URL only.
- F7: The feedgrab 0.10.0 install moves from v4.5.0 to v5.0.0: the data model, settings and `savePage` need nothing new from feedgrab, so v4.5.0 can ship while feedgrab's release is pending; only reading the open page (`describePageItem`) needs 0.10.0.
- F8: The card's labels are 11 px and a snoozed page's label is short (the time today, the weekday within a week, else the date; the tooltip has the full time), so "Bookmarked" and snooze times fit 420 px with Inter, measured in the built popup.
- F9: On single-page apps (YouTube, DEV) the head keeps describing the first page after in-app navigation, so the card showed it. feedgrab 0.11.0 ignores such a head and says `stale`; the popup then fetches the URL again from inside the tab (same origin, the user's cookies; `content.fetch` in Firefox), 8 s at most, and describes that document. The open page still gives the feed role, the view and the offline article, since the live body is what the user sees and a fetched app shell may lack them. Without the fetch, the card keeps the tab's URL and title and no image rather than another page's.
- F10: The user asked for a built-in **View** action with its own **Viewed** list. Viewed is a list like Later: a new item state `viewed` (the `state` index is a plain string, so no schema change), a tab after Snoozed on the Ghostify page (the popup's order) and in the popup's More menu, and an `add-to-tab` option. View = hide, add to Viewed, open the link in a new tab (switching to it), then AI summarize and index without waiting, like Later (user's choice).
- F11: New atomic actions (user's choice): `open-link` (the tab the action came from), `open-tab` (new tab, in the background or switching to it), `open-window` and `copy-link` (the URL, a Markdown link, or the title and URL). Each is a no-op for an item without a URL.
- F12: Steps run in the background, which doesn't know the tab an action came from. `ActionCtx.tabId` is the sender's tab, set by the guard for `act` and `runAction` (a caller can't choose it); the popup has no tab, so `open-link` falls back to the active tab of the last-focused window.
- F13: The Chrome MV3 service worker can't write the clipboard. `services.copy` uses the existing offscreen document there (reasons `WORKERS` and `CLIPBOARD`, created by one shared `ensureOffscreen`), and `navigator.clipboard` in Firefox's background page; both need `clipboardWrite`, which shows no install warning.
- F14: Existing users get View in their action list and card menus (missing built-ins come back); a stored tray is kept as it is, so View is in the default tray only. The popup's page card keeps its four buttons so they still fit 420 px.
- F15: On DEV.to's signed-in feed the Show hidden veil drifted off its post and the post's own parts could paint over it: feedgrab's `overlayItem` held the layer at its static position plus margins re-measured on resize. feedgrab 0.12.0 (its T61) makes the layer pure CSS on a positioned, isolated item, so nothing is measured or run on scroll; Ghostify only takes the release.
- F16: The undo button of a veiled post (Show hidden) moves from the page-level pins into the veil's own layer (user's choice), placed by CSS at the ghost button's corner (`buttonInset`), so it stays on its post through any reflow and under the site's header with it. Its label keeps the user's side unless `flip` is on and the corner leaves no room for it inside the post; it is always shown. Presses stop at the button, so a card link doesn't open. The pins lose the `always`/`onClick` options only the undo pins used.
- F17: The veil's box draws its edge with `border` instead of `outline`, so a post that clips its children (`overflow: hidden`) keeps it.
- F18: Ghostify's lockfile pins feedgrab 0.12.0 by its release tarball's hash. This session could only push a branch, so it was built and tested against a local `npm pack` of the tagged commit, and `bun.lock` carries that tarball's hash; once the release exists, `bun install` refreshes it if the published tarball differs, before the v5.1.1 tag is pushed.
- F19: The user asked for the veil's look in Settings: colour, opacity, border and outer shadow. A `VeilStyle` (tint colour and strength, blur, saturation, border colour, width and style, corner radius, outer shadow and its colour) with presets and per-site looks, like the label style. The outer shadow falls outside the post, so a post that clips its children hides it; the card says so.
- F20: The undo button's label lines up with the button's outer edge (right corners: right edge) instead of centring under it, so a label wider than the button stays inside the post; the Veil card's preview uses the same rule (`undoSide`, in `src/sites/highlight.ts` so the options page doesn't load feedgrab's overlay).
- F21: The Show hidden veil let hovers and clicks reach the hidden post's links (feedgrab's layer ignored the pointer). By the user's choice the fix is a generic feedgrab option (0.13.0, its T63: `overlayItem` `block`), with feedgrab's IIFE budget raised to 125 KB. The veil blocks only while it has an undo button (Show hidden, picker off); the picker's veil stays click-through so feeds can be picked. Hover events still bubble, so the ghost button hides over a veiled post. Limits: the post itself still matches CSS `:hover` (card-level effects can show), and the site's capture-phase listeners still see presses, retargeted to the veil.
- F22: The popup's page buttons, its tabs and the ghost button's tray now share one default order, each still set on its own (user's choice): actions Bookmark, Ghostify, Later, Snooze; Bookmark only and View are present but not active. `actions.page` (action ids, in order; listed means active) joins `actions.tray`, both seeded by `DEFAULT_ORDER`. Ghostify may be in a tray, and is in the default one. Upgrade: when the stored actions have no `page` (settings from before 5.3), a global tray equal to the old default (Bookmark, Bookmark only, Later, View, Snooze) becomes the new default; customized and per-site trays are kept.
- F23: The page card runs actions, any enabled one (built-in or custom), instead of setting a list. `savePage({ draft, keys, actionId, snoozeUntil?, article? })` stores the page once (a stored key, else the draft), writes the offline article, then runs the action with `openPage`, which skips steps flagged `opens` (open-link, open-tab, open-window: the page is already open). A picked snooze time (`ctx.snoozeUntil`) replaces the snooze step's days. Undo stays in the popup (snapshot and restore), so it survives the service worker sleeping.
- F24: Both popup rows keep four slots, so the 420 px popup is unchanged (user's choice): the first three active entries, then More with the rest (no More for three or fewer). A slot's label is cut after `MAX_SLOT_LABEL` (10) characters with an ellipsis and a tooltip with the full name; More menus show full names. On the card, an action with a snooze step opens the snooze times; the pressed button is the item's current action (its list's name, or the snooze end), and clicking it removes the page with Undo. The card's icons are the action menus' (`ActionIcon`).
- F25: Tabs are their own settings, separate from actions (Bookmark and Bookmark only both fill Bookmarked): `tabs = { list: TabDef[]; popup: string[] }`. Built-in tabs can be renamed, not deleted. Inbox is special: not in `list`, so it can't be created, renamed, deleted or filled by an action, but `inbox` may be in `popup`, so it can be moved or turned off there. Default popup order Inbox, Bookmarked, Ghostified, Later, Snoozed (Viewed off), so the bar reads Inbox, Bookmarked, Ghostified, More (user's choice). The popup opens on its first tab; the Ghostify page shows the popup's order, then the rest. `src/store/tabs.ts` imports only types, so content scripts don't load Dexie.
- F26: Custom tabs (user's choice): ids `tab-xxxxxxxx`, stored as the item's `state` (the index is a plain string, so no schema change), shown with a folder icon. `add-to-tab` takes a new `tab` param type that lists the tabs in settings (not Snoozed, which needs a time). Deleting a tab moves its items to a tab the user picks (default Ghostified), points its add-to-tab steps there, and drops it from the popup. Items whose tab is gone (after a backup import) move to Ghostified.
