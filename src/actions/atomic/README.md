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

   /** Opens the item's page in a new tab. */
   export default defineAtomic({
     id: 'open-tab',
     label: 'Open in a new tab',
     description: 'Opens the item’s original page in a background tab.',
     // Options the user sets per step; `paramsFor` fills defaults and clamps numbers.
     params: { active: { type: 'select', label: 'Tab', default: 'no',
       options: [{ value: 'no', label: 'In the background' }, { value: 'yes', label: 'Switch to it' }] } },
     run: async (ctx, { active }) => {
       if (ctx.item.url) await browser.tabs.create({ url: ctx.item.url, active: active === 'yes' });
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
     await run(ATOMIC_ACTIONS.get('open-tab'), ctx);
     // expect(...)
   });
   ```

Helpers used only by your action can live next to it, but in a file that is not `*.ts` at the top
of this folder (e.g. in a sub-folder), so the registry doesn't load them as actions.

## What `run` gets

- `ctx.item`: the stored item (it already exists when the first step runs).
- `ctx.patch(fields)`: writes to the item (an `undefined` value removes a field) and updates `ctx.item`.
- `ctx.settings`, `ctx.now`.
- `ctx.services`: background work, `enrich(key)` (summary and tags) and `embed(key)` (semantic index).
  Check `ctx.settings.ai.enabled` first; AI steps do nothing while AI is off.

Steps run in the background service worker, never in a page, so they may use IndexedDB, the AI
queue and `browser.*` APIs.

## Hiding

Set `hides: true` on an action that hides the item from the feed (as `hide` does). A top-level
action with no hiding step leaves the item on the site with its button pinned on it, and running it
again removes the item.
