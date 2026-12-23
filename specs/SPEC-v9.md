# Ghostify v9: veils that hide what you want, and feeds with names

v8 (`specs/SPEC-v8.md`) made Ghostify sound and tidy. v9 makes the veil over a Blurred post predictable: on some feeds (YouTube's watch-page sidebar) a post's text shows through it, sharp, while on others (YouTube's home page) all of it is blurred. Now you choose what is hidden, per site and per feed, and every feed has a name to choose it by.

## Veil modes
- **Veil** (the default) looks exactly as before v9: it blurs what the page lets it, so text can show through on some sites.
- **Deep Veil** blurs all of the post, text included, on every site and feed.
- **Media Veil** blurs only pictures and videos; text stays sharp and readable on every site and feed.
- **One veil per post.** Every mode draws a single veil over the post, whatever is inside it, and a post is exactly as it was once unveiled.
- **The rest of the veil's look stays yours.** Tint, blur, colour kept, border and shadow work in every mode, and presets change the look but not the mode.
- **The preview tells the truth.** Settings shows a post with a picture and text on a page where text shows through, so each mode looks there as it does on a site.

## Per site and per feed
- **A feed can have its own veil**, with its mode and its look, as a site can. A feed's veil wins over its site's, which wins over the one for all sites.
- **It stays with its feed** when the feed is edited, and goes when the feed is removed. Backups, preferences and resets cover it.

## Named feeds
- **Every feed has a name**, shown wherever feeds were numbered: Settings → Sites, Settings → Appearance and the Grab panel.
- **Existing and new feeds are named for you** after their page and number: the first feed of `/` is `home-feed-1`, the second of `/explore` is `explore-feed-2`. Names are lowercase, without special characters, and numbered across a page's logged-in and logged-out views, so each is unique on its site.
- **You can rename a feed** in Settings → Sites and in the Grab panel. Updates, edits, exports and imports keep the name.

## Ownership
feedgrab owns covering an item so nothing shows through, finding an item's media, and a feed's `name` field (its spec 05). Ghostify owns the modes, their look, where they are chosen, and how feeds are named.
