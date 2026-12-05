# Atomic actions

An atomic action is one small step: hide an item, add it to a tab, snooze it, summarize it. Top-level
actions (Ghostify, Bookmark, Later, …) are lists of these steps, edited in **Settings → Actions**.

Every `.ts` file in this folder is loaded by `../registry.ts`. A new file shows up in Settings right
away, with its options, ready to be added to any top-level action.

## Add one

1. Create `src/actions/atomic/<id>.ts`. The file name is the id (lowercase, with dashes) and must be
   unique. Export one action, built with `defineAtomic`, as the default export:

   ```ts
   import { browser } from 'wxt/browser';
   import { defineAtomic } from '../define';

   /** Closes the tab the action came from. */
   export default defineAtomic({
     id: 'close-tab',
     label: 'Close the tab',
     description: 'Closes the tab you ran the action from.',
     // Options the user sets per step; `paramsFor` fills defaults and clamps numbers.
     params: { delay: { type: 'number', label: 'After (seconds)', default: 0, min: 0, max: 60 } },
     run: async (ctx, { delay }) => {
       if (ctx.tabId === undefined) return;
       await new Promise((r) => setTimeout(r, Number(delay) * 1000));
       await browser.tabs.remove(ctx.tabId);
     },
   });
   ```

2. Add `tests/actions/<id>.test.ts`. `tests/actions/ctx.ts` gives you a stored item and a context
   (`makeCtx`) and runs an action with its options filled in (`run`):

   ```ts
   import { ATOMIC_ACTIONS } from '@/src/actions/registry';
   import { makeCtx, run } from './ctx';

   it('does its step', async () => {
     const ctx = await makeCtx();
     await run(ATOMIC_ACTIONS.get('close-tab'), ctx);
     // expect(...)
   });
   ```

`open-link`, `open-tab`, `open-window` and `copy-link` are small real examples. If a new file is
missing from the registry in tests, clear Vitest's transform cache (`rm -rf node_modules/.vitest-cache`).

Helpers used only by your action can live next to it, but in a file that is not `*.ts` at the top
of this folder (e.g. in a sub-folder), so the registry doesn't load them as actions.

## What `run` gets

- `ctx.item`: the stored item (it already exists when the first step runs).
- `ctx.patch(fields)`: writes to the item (an `undefined` value removes a field) and updates `ctx.item`.
- `ctx.settings`, `ctx.now`.
- `ctx.tabId`: the tab the action came from (a site's page or the Ghostify page); unset from the
  popup, where the active tab is the one the user sees.
- `ctx.snoozeUntil`: a snooze end the user picked (the popup's snooze times), if any.
- `ctx.services`: background work, `enrich(key)` (summary and tags) and `embed(key)` (semantic index).
  Check `ctx.settings.ai.enabled` first; AI steps do nothing while AI is off. `copy(text)` writes
  the clipboard (the service worker has none of its own).

Steps run in the background service worker, never in a page, so they may use IndexedDB, the AI
queue and `browser.*` APIs.

## Options

An option's `type` is `number` (clamped to `min` and `max`), `select` (one of `options`), `text`,
or `tab`: a tab id, picked in Settings from the tabs there (the built-in ones but Snoozed, and the
user's own). A tab can be deleted after a step names it, so check it when the action runs, as
`add-to-tab` does with `targetTabs(ctx.settings.tabs)`.

## Hiding

Set `hides: true` on an action that hides the item from the feed (as `hide` does). A top-level
action with no hiding step leaves the item on the site with its button pinned on it, and running it
again removes the item.

## Opening

Set `opens: true` on an action that opens the item's page (as `open-tab` does). When the popup's
page card runs an action on the page that is already open, such steps are skipped.
