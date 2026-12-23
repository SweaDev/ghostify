# Ghostify v10: each feed its own way

v9 (`specs/SPEC-v9.md`) gave every feed a name and let it have its own veil. The feeds of one site can differ a lot (a home page's grid of large cards, a narrow list beside a video), so v10 lets a feed have its own ghost button too. v10 stays open: later slices join it before it closes as 10.0.0.

## What a feed can have of its own (v9.1.0)
- **Position, look, labels and veil**, in Settings → Appearance: pick a site, then one of its feeds, and every card there follows. Each is its own choice, so a feed can have its own position and still use its site's look.
- **The long-press tray**, in Settings → Actions, with the same feed picker.
- **A feed's own wins** over its site's, which wins over the one for all sites. It starts from what the feed used until then, and nothing changes for a feed that has nothing of its own.
- **The pickers say** what each site and feed has of its own.

## On the page
- **Each post follows its feed**: the ghost button and its tray, the buttons pinned on posts, and the undo button on Blurred posts and in Showing hidden.
- **An action in a feed's tray runs** like one in its site's. A page still can't run an action that no tray of its site offers.
- **It stays with its feed** when the feed is renamed, and goes when the feed is removed. Backups, preferences and resets cover it.

## Ownership
All of this is Ghostify's: feedgrab only tells which feed an item is in.

## Audit fixes (v9.1.1)
An audit of the whole repo after 9.1.0 found these; each has a test that fails without its fix.
- **Escape, Tab and focus** go to the topmost menu or dialog only: Escape in an enlarged image leaves the viewer open.
- **Nothing is lost**: Undo of Unghostify brings the thumbnail back, and two settings or sites changed at almost the same moment are both kept, also from two pages.
- **Load full content** reads a page in its own charset, and an article is sanitized whenever it is shown, wherever it came from.
- **Damaged stored settings** fall back to their defaults instead of breaking a page.
- **Stopping AI works at any time**: while the in-browser AI starts, while a model loads, and for Test. An Ollama that was down is asked again. A typed model id or URL is saved when you leave the field.
- **Least rights**: the offscreen AI page answers only the background, extension pages can't post a form, and only the release job that publishes can write to the repository.

## Tidying (v9.1.2)
Nothing changes for the user.
- **One module, one job**: the Sites settings, the Ghostify page, the Grab session and the page runtime are split; the popup loads only what it shows.
- **Clear layers**: page, store and background code never imports the settings and page UI, and the UI never imports the background; a test keeps it so.
- **One helper per job**, and every message from a page has its own rule for what may be in it.

## Longer post ids (v10.0.0)
- **Why**: a post's id is a 32-bit hash. With 10,000 posts saved on one site, about 1 in 430,000 new posts would be hidden by mistake. feedgrab 0.16's ids have 96 bits and start with the old id.
- **You decide when**: a library from before 10.0 keeps its short ids, and works as before, until you run the upgrade. New libraries start with long ids.
- **The upgrade** takes a snapshot, then converts every post saved with its link, with all that belongs to it, in one step. A post without a link is converted the next time it shows on a page. Pages open meanwhile keep hiding what they hid.
- **Backups fit either way**: restoring a data backup converts its posts to the ids this library uses. A full snapshot brings back the ids it was made with, so it also undoes the upgrade.

## Upgrades and storage in Settings → General (v10.0.0)
- **Upgrades**: each version that changes stored data in a way you may want to time adds its own upgrade here. The latest is open, older ones are collapsed. Each says what it changes and whether it is available, done (and when) or not needed. None runs by itself.
- **One notice**: after an update that adds an upgrade you can use, the first active site you open says so once, with a way to the upgrade. It never comes back for that version.
- **Storage**: Ghostify asks for unlimited storage at install, so Chrome doesn't clear its data when the disk is nearly full. A box shows the space used and whether the data is protected, and asks the browser where it isn't.
