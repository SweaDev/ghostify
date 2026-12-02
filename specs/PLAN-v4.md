# Ghostify v4: Plan

Spec: `specs/SPEC-v4.md`. Tasks: `specs/TASKS-v4.md`. No feedgrab work.

## Data model (Dexie v11)
```ts
type ItemState = 'ghost' | 'bookmark' | 'later' | 'snoozed';
interface GhostItem {            // v3 fields, plus:
  pin?: string;                  // set: the item stays on the site with this action's button pinned; unset: hidden
  index?: 1;                     // in the semantic index; the backfill embeds only these
  order?: number;                // position in Later (ascending)
  snoozeEnd?: 'bookmark';        // snoozed before v4: becomes a hidden bookmark when it expires
}
// items: 'key, state, host, createdAt, snoozeUntil, *tags, [state+createdAt], kind, [state+order], index'
```
- v11 upgrade: hand-ghostified items (`ghost`, no `auto`) become `bookmark`; snoozed items get `snoozeEnd: 'bookmark'`; every item gets `index: 1`; Later items get `order` by `createdAt`. Restoring a backup from schema < 11 maps its items the same way.
- `expireSnoozes` unghosts expired items (or makes them hidden bookmarks with `snoozeEnd`). `returnedAt` and "Back from snooze" are retired.
- `feedState(host, ids)` replaces `ghostedIds`: `{ hidden: string[]; pins: Record<id, actionId> }` (the `isGhosted` reply).
- Inbox is a view: the first `actions.inboxSize` Later items by `order`.

## Actions
```ts
// src/actions/define.ts
interface ActionCtx { item: GhostItem; settings: Settings; now: number;
  patch(p: Partial<GhostItem>): Promise<GhostItem>; services: ActionServices }
interface ActionServices { enrich(key: string): Promise<void>; embed(key: string): Promise<void> }
interface ParamSpec { type: 'number' | 'select' | 'text'; label: string; default: string | number;
  min?: number; max?: number; options?: { value: string; label: string }[] }
interface AtomicAction { id: string; label: string; description: string;
  params?: Record<string, ParamSpec>; hides?: true; run(ctx: ActionCtx, params: Params): Promise<void> }
// src/store/actions.ts (Settings.actions)
interface ActionStep { atomic: string; params?: Params; wait: boolean }
interface TopAction { id: string; label: string; enabled: boolean; builtin?: true; steps: ActionStep[] }
interface LabelStyle { show: boolean; color: string; background: string; size: number; weight: number; radius: number }
interface ActionSettings { list: TopAction[]; tray: string[]; siteTrays: Record<string, string[]>;
  label: LabelStyle; inboxSize: number; longPressMs: number }
```
- Atomic actions are `src/actions/atomic/<id>.ts`, each `export default defineAtomic({...})`; `src/actions/registry.ts` loads them with `import.meta.glob` and rejects duplicate ids and ids that differ from the file name. Unknown ids in saved actions are skipped.
- v4 atomics: `hide`, `add-to-tab` (`tab`: ghost, bookmark, later; later appends), `snooze` (`days`, 3), `ai-summarize`, `ai-index` (sets `index`, embeds). AI steps are no-ops while AI is off.
- Built-ins: Ghostify `[hide, add-to-tab ghost]`; Bookmark + Hide `[hide, add-to-tab bookmark, ai-summarize·bg, ai-index·bg]`; Bookmark Only `[add-to-tab bookmark, ai-summarize·bg, ai-index·bg]`; Later `[hide, add-to-tab later, ai-summarize·bg, ai-index·bg]`; Snooze `[hide, snooze 3]`. Tray: the last four. `ghostify` can't be turned off or deleted.
- `trayFor(settings, siteId)`: the site's own tray, else the global one, enabled actions only. `normalizeActions` drops unknown ids, clamps numbers, restores missing built-ins.
- Runner `src/actions/run.ts` (background): create the item (`ghostify`) or snapshot it for Undo; an action without a hiding step on an item it already pins removes the item (toggle); run steps in order (`wait: false` started, not awaited); if no hiding step ran, `pin = actionId`, else `pin` cleared; keep the snapshot 60 s for `undoAction`.
- AI runs only through atomics: `afterGhostify` goes; auto-ghostify rules run Ghostify; `missingKeys` lists only `index: 1` items.
- Messages: `act({ draft, actionId })` (content), `runAction({ key, actionId })` (pages), `undoAction({ key })`. The guard lets content scripts send `act` (own host, action `ghostify` or in the site's tray) and `undoAction` (own host).

## Modules
| Module | Change |
|---|---|
| `src/store/db.ts`, `items.ts`, `backup.ts`, `rekey.ts` | v11, `feedState`, `upsert`, Later order helpers, snooze end, backup mapping, merge rank `snoozed > later > bookmark > ghost` |
| `src/actions/define.ts`, `registry.ts`, `atomic/*.ts`, `atomic/README.md` | Atomic contract, registry, the five atomics, how to add one |
| `src/store/actions.ts`, `settings.ts` | Top-level actions, tray, label style, inbox size, long press |
| `src/actions/run.ts`, `src/background/handlers.ts`, `guard.ts`, `jobs.ts`, `src/store/index-status.ts`, `src/messaging.ts` | Runner, messages, guard, AI only via actions |
| `src/feed/api.ts`, `runtime.ts`, `content.ts`, `ghost-button.ts`, `src/feed/pins.ts` | Main click via `act`, tray, pins, toggle, Undo |
| `src/ui/Dashboard.tsx`, `ItemCard.tsx`, `ActionMenu.tsx`, `BulkBar.tsx`, `LaterList.tsx` | Tabs Inbox, Ghostified, Bookmarks, Later, Snoozed; action buttons; bulk; Later order (`@dnd-kit/sortable`) |
| `src/ui/ActionsSettings.tsx`, `entrypoints/options/App.tsx` | Settings → Actions |

## Releases
| Tag | Contents |
|---|---|
| v3.1.0 | Data model, atomic actions, top-level actions, runner and messages; the ghost button and the Ghostify page run actions; Bookmarks tab |
| v3.2.0 | Long-press tray with labels, pinned buttons, toggle and Undo |
| v3.3.0 | Inbox, Later order, bulk actions |
| v4.0.0 | Settings → Actions, docs |

## Decisions
- F1: Actions don't fit v3 (the button's look), so they start the v4 set. Hiding stays feedgrab `removeItem`, and trays, pins, tabs and actions are product UI, so there is no feedgrab work.
- F2: Atomic actions run only in the background (they need IndexedDB, the AI queue and tabs, which content scripts must not reach). The content script only reflects the result: it hides the item or pins its button.
- F3: Visibility comes from the steps: an item is hidden when a step marked `hides` ran, otherwise it stays on the site with the action's button pinned. There is no separate "show" atomic.
- F4: An action with no hiding step is a toggle: running it on an item it already pins removes the item (Bookmark Only clicked again).
- F5: Before v4, every hand-ghostified item was hidden and got AI work, which is Bookmark + Hide now, so the v11 upgrade moves them to Bookmarks and keeps them indexed (user's choice). Items hidden by an auto rule stay in Ghostified, and new rule matches run Ghostify (no AI). Items snoozed before v4 end as hidden bookmarks, keeping the promise that they would come back (user's choice).
- F6: A snooze that ends unghostifies the item: it leaves Ghostify and shows on the site again (user's choice). "Back from snooze" is retired.
- F7: Inbox is a view of the first Later items, not a state, so it needs no bookkeeping: acting on an item takes it out of Later and the next one shows. Inbox ignores the search and filters.
- F8: Bookmarks are Ghostify's own tab, not browser bookmarks, so no new permission.
- F9: Thumbnails stay part of storing an item (as in v2), not an atomic action.
- F10: One label style for every tray button, the label text per action.
- F11: The tray also opens with a right-click on the button and with the arrow keys and the Menu key, so it works without a long press.
- F12: Pages already open don't reveal or pin items changed elsewhere until they reload, as before.
- F13: Bookmark Only pins its tray button on the item, always visible (user's choice), where that button's tray slot would be.
- F14: Push this set's work to the session branch; tags stay local and are listed in `scripts/release-tags.txt`.
- F15: Later keeps its own order while it is neither searched nor filtered; then the sort applies, and the page says so. Inbox offers Later too (it sends the item to the end of Later).
- F16: Tray and pin labels move below their buttons when the button sits at the top edge of the window, so they're never cut off.
- F17: Bulk actions run one item at a time through the background, and their Undo undoes each item's last action.
- F18: dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`, MIT) reorders Later, with its keyboard sensor for keyboard users.
- F19: An open tray follows the pointer: hovering another feed item moves the ghost button and its open tray there (its actions then act on that item); off the items, it stays where it is (v4.0.1).
- F20: The toolbar icon (16 and 32 px) is the same mark redrawn to read at that size (full-bleed deeper tile, larger outlined ghost, bigger eyes, no gloss or sparkles); 48 and 128 px keep the full mark. A WXT `build:done` hook replaces auto-icons' 16 and 32 px output, since auto-icons scales one image to every size (v4.0.2).
- F21: Tray and pin labels float above their buttons (below at the window's top edge) and show one at a time: on hover, on keyboard focus, or on a first tap, which selects the button without running it; the next tap runs it. Buttons keep an even gap. With labels off, every tap runs its button. A patch release, as the user chose for 4.0.1 (v4.0.3).
- F22: Tray buttons haunt the item like the ghost button: on hover, keyboard focus (not the focus the tray gives its first button on opening) and while a tap keeps one selected, whether or not the action hides the item. The Item mist switch turns this off too (v4.0.4).
- F23: The veil (show-hidden and the selector editor) labels each hidden item with its list (Ghostified, Bookmarked, Later, Snoozed), led by the Ghostify glyph; `isGhosted` returns each hidden item's state (user's choice).
- F24: Show hidden is one remembered switch for every tab and site (`local:showHidden`, off by default), kept out of settings so flipping it doesn't restart the feed runtime. While on, hidden items stay under the veil; the ghost button and pins keep working on the other items (user's choice).
- F25: The popup has icon tabs Inbox, Bookmarked and Ghostified, and a More slot (Later, Snoozed) that shows the picked list in its place; it opens on Inbox. Layout B of three sampled (user's choice). Cards show their actions on hover or focus only.
- F26: The popup and the Ghostify page share the card actions with Undo (`useItemActions`) and the empty-state texts. Popup tabs and show hidden ship as 4.1.0, a minor release.
- F27: The Ghostify page follows the popup: tabs Inbox, Bookmarked, Ghostified, Later, Snoozed (all five shown, no More menu), opening on Inbox; "Bookmarked" names the list everywhere (user's choices). A patch release (v4.1.1).
- F28: Labels default to Midnight ring (a dark pill with a light outline and a soft shadow), chosen by the user from sampled looks on light, dark, photo and busy pages; Midnight ring, Light glass, Ghost violet and High contrast are presets.
- F29: The label look moves from Settings → Actions to Appearance → Labels, global and per site like the button's look (`ui.labelStyle`, `ui.siteLabelStyles`, `labelFor`), with outline, shadow and a frosted backdrop. A label set in Actions before carries over; one never changed takes the new default (user's choices).
- F30: Label presets set colors, outline, shadow and backdrop only; size, weight, radius and show stay as set. Released as 4.2.0, a minor release.
- F31: Labels sit above (default) or below their buttons, at a distance of 0–16 px (default 3), and flip to the other side at the window edge unless the user turns that off (on by default); part of the label look, so global or per site. Presets leave them alone. A minor release (v4.3.0).
- F32: While its tray is open, the ghost button becomes a muted tile with an × ("Hide actions"), since its click only closes the tray; picked by the user from four sampled looks. It doesn't follow the site's button style, so it never looks like an action.
- F33: With show hidden on (not while picking), each veiled item gets a button at the ghost button's own spot, above the veil, labelled with its list and always showing its label (when labels are on); the ghost button and tray skip the item. Bookmark-only pins stay as they are (user's choice: items an action hid keep the veil, others look like Bookmark only).
- F34: That button unghostifies the item; the background records an undo snapshot for unghostify from pages, so the toast's Undo restores it exactly (snooze time included). A minor release (v4.4.0).
- F35: Under show hidden the undo button alone names an item's list; the veil draws no label there (the picker's veil keeps its labels). Every pin (Bookmark only included) now sits at the ghost button's own spot, and a pinned item shows no ghost button: its pin is undone first (user's choice). A patch release (v4.4.1).
- F36: The veil (show hidden and the picker) lives inside each veiled item, in a layer from feedgrab's `overlayItem` (feedgrab T55, v0.9.0), so it scrolls with the item and stays under the site's headers and menus. The ghost button, tray, aura and pins stay in Ghostify's top-level layers, placed in document coordinates so the page's scrolling carries them, and ride with their item: no clamp to the window edge, and hidden while a site element covers their spot (user's choices). The aura is not clipped by site bars. A patch release (v4.4.2).
