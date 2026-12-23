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
