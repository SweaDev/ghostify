# Ghostify v8: sound, tidy and presentable

v7 (`specs/SPEC-v7.md`) makes Settings → General the place to save, restore and start over, and adds Queue. v8 comes from an audit of Ghostify and feedgrab: it fixes what the audit found, removes the copies of feedgrab's rules, tidies the code, and gives Ghostify a README that invites people to try it.

## Fixes
- **AI pause follows restores and resets.** Restoring a backup or resetting settings that changes *AI paused* pauses or resumes the AI queue at once, as the button does.
- **Regenerate says why.** Asking for a summary when no model can make it shows the reason instead of nothing.
- **Leaving a site shows its posts again.** When a site is turned off or a single-page site moves to a page Ghostify doesn't cover, the posts it hid on that page come back.
- **No hidden post slips through.** A post that should be hidden stays hidden when the background is briefly unavailable.
- **The Grab panel never disappears.** Popping the panel out keeps it docked until its window opens.
- **The page card always loads**, and on `www.` hosts it recognizes the site's feeds.
- **Sites never overwrite each other** (`a.b.com` and `a-b.com`), and adding a site registers its content script once.
- **Restores are exact.** A full restore leaves no thumbnails of posts it removed, and a backup from a newer Ghostify is refused with a message.
- **Everything is backed up.** The Grab panel's *Advanced* sections remember their state as a preference, so backups, restores and resets cover it.
- **The page can't unveil hidden posts**: only Ghostify's picker turns the veil off.

## Tidy
- Entrypoints only mount; code that reads the database lives outside the content-script folder; one helper per job; tests for the modules that lacked them.
- Snapshots leave out the AI activity log and the decision cache, so they stay small.
- The release workflow runs on the Node and Bun versions `package.json` asks for, and checks the tag against the version.

## Presentable
- No DEV challenge text outside `CHANGELOG.md` (the submission screenshots stay where the published post loads them).
- A short README: what Ghostify is, screenshots of today's UI, install, a quick start, privacy and AI, recent updates, built on feedgrab. The full feature tour, guide and development docs move to `docs/`.
- dev.to stays the built-in site; the README presents Ghostify for any feed, with dev.to as the ready-made example.

## Built on feedgrab 0.14
Ghostify uses feedgrab's own rules instead of copies: its `www.` host match, `itemIdFor`, content kinds, provider labels, the overlay attribute, `parseLlmRequest` for AI requests from pages, and its `feedgrab-proxy-only` build (feedgrab `spec/TASKS-04.md` T74–T78).

## Ownership
Fixes, tidying and docs are Ghostify's. The rules in *Built on feedgrab 0.14* are feedgrab's and land there first.
