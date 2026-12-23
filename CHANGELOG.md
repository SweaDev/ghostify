# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [10.0.0] - 2026-12-23
### Added
- **Settings → General → Upgrades**: versions that change how your posts are stored offer their upgrade here, and you decide if and when to run it. After such an update, the first active site you open says so once.
- **Longer post ids**, the first of these upgrades: in a large library, a new post can no longer be taken for a saved one and hidden by mistake. New installs have them from the start.
- **Settings → General → Storage** shows the space Ghostify uses and whether your browser keeps it.
### Changed
- Ghostify asks for the `unlimitedStorage` permission, so Chrome doesn't clear your posts when the disk is nearly full.
- Data backups can be restored into a library with either kind of ids.
- Built on feedgrab 0.16: long item ids, and post text can't pose as an instruction in AI rule checks.
- jsdom 31, auto-icons 2, Playwright 1.66 and Transformers.js 4.3.2.

## [9.1.2] - 2026-12-23
### Changed
- Tidier code with no change in how Ghostify works: large modules are split, drawing code shared by pages and Settings has its own place, and a test keeps the parts apart.
- The popup loads less code.
- Every message from a page to the background has its own check; a message without one is refused.

## [9.1.1] - 2026-12-23
### Changed
- A typed AI model id is saved when you leave the field or press Enter, not on every key.
- Dependency updates.
### Fixed
- Escape in an enlarged image closes only the image, and in a menu only the menu. Tab stays inside an open dialog.
- Undo of Unghostify brings back the post's saved thumbnail.
- **Load full content** reads pages that aren't in UTF-8 without garbling them.
- Two settings or sites changed at almost the same moment are both kept, also from two pages.
- Stopping an AI job works while the in-browser AI starts or a model loads, and for **Test**.
- An Ollama decision model isn't treated as a chat model for 10 minutes after Ollama was unreachable.
- Damaged stored settings fall back to their defaults instead of breaking a page.
### Security
- Articles are sanitized whenever they are shown, also from a restored backup file.
- The page that runs in-browser models answers only Ghostify's background.
- Ghostify's pages can't post forms.
- Only the release job that publishes can write to the repository, and it runs no other code.

## [9.1.0] - 2026-12-23
### Added
- A feed can have its own ghost button position, look and labels (Settings → Appearance) and its own long-press tray (Settings → Actions), as well as its own veil. Without them it uses its site's.
### Changed
- In Settings → Appearance, the feed picker is next to the site picker and applies to every card, not only the veil.

## [9.0.0] - 2026-12-23
### Added
- Three veils over Blurred posts: **Veil** (as before, the default), **Deep Veil** (blurs all of the post, text included, on every site) and **Media Veil** (blurs only pictures and videos), in Settings → Appearance → Veil.
- A feed can have its own veil, as a site can.
- Every feed has a name, such as `home-feed-1` or `explore-feed-2`, that you can change in Settings → Sites and in the Grab panel. Feeds you already have are named for you.
### Changed
- The veil's preview shows a post with a picture and text, also on a page where text shows through the plain Veil, as on YouTube's sidebar.
- Settings and the Grab panel show feeds by name instead of number.
- Built on feedgrab 0.15.0.

## [8.0.0] - 2026-12-09
### Changed
- Built on feedgrab 0.14.2: its www. host match, item ids, content kinds, provider names, overlay attribute and model providers replace Ghostify's copies.
- Content scripts leave out the AI SDK through feedgrab's own proxy-only build.
### Removed
- The build plugin that stubbed feedgrab's model runner.
### Security
- AI requests from web pages reach a model only in the shape feedgrab sends; anything else is refused.

## [7.4.1] - 2026-12-09
### Changed
- The release workflow uses Node 24 actions (checkout and setup-node v7), so GitHub no longer warns that Node 20 is deprecated.

## [7.4.0] - 2026-12-09
### Added
- `bun run screenshots` takes the README pictures from a demo feed, for the feed, popup, Queued, a post in the dark theme and Appearance.
- Docs: a feature tour, a guide to AI setup and known limits, and a developer page with every command, the release steps, the specs and the permissions.
### Changed
- A short README with today's pictures, install, a quick start, privacy and AI, and only the updates that still matter.
- `AGENTS.md` lists every script, the commit prefixes, the tag name and the README's shape, in step with feedgrab's.
### Removed
- The DEV challenge post; its pictures stay for the published article.

## [7.3.2] - 2026-12-09
### Changed
- Snapshots leave out the AI activity log and the decision cache, so they stay small; restoring one keeps the current ones.
- The release workflow runs on Node 24 and a pinned Bun, checks the tag against the version, and has write access only to publish.
- The Settings and popup apps live in `src/ui`, the article reader outside the content-script folder, and shared helpers in `src/util.ts`.
### Fixed
- The Grab panel outlines a field whose rule is an XPath or an item-relative (`:scope >`) selector.
- The build fails if it can't keep the AI SDK out of content scripts.

## [7.3.1] - 2026-12-09
### Fixed
- AI pause follows restores and resets at once, as the pause button does.
- Regenerate says why a summary can't be made instead of doing nothing; a failed semantic search says why too.
- Posts Ghostify hid come back when a site is turned off or a single-page site moves to a page Ghostify doesn't cover.
- A post that should be hidden stays hidden when the background is briefly unavailable.
- Popping the Grab panel out keeps it docked until its window opens; the popup says why the panel couldn't open.
- The page card always finishes loading, and recognizes a site's feeds on its www. host.
- Sites added at the same time, or with similar names (a.b.com and a-b.com), never overwrite each other; settings pages keep changes made elsewhere meanwhile.
- A full restore leaves no thumbnails of posts it removed; a backup from a newer Ghostify is refused with a message.
- The Grab panel's Advanced sections remember their state as a preference, in backups, restores and resets.
- A page can't turn off the veil over hidden posts; only Ghostify's picker does.
- Old undo entries and unanswered AI page channels no longer pile up.

## [7.3.0] - 2026-12-09
### Added
- A Queue action that hides a post into the new Queued tab; the tray and popup buttons start as Queue, Bookmark, Ghostify, Later, Snooze.
- Queued groups posts by the day they were queued, latest first; Today always shows and says when nothing was queued today.
### Removed
- Inbox and its size setting: Queued takes its place in the popup's tabs.

## [7.2.0] - 2026-12-07
### Added
- The popup's eye button is a menu of three views of hidden posts, each with an icon and a label: Hidden, Blurred and Showing hidden, which shows them in full with only an undo icon.
### Changed
- The old Showing hidden view is now called Blurred; an older backup's Show hidden restores as Blurred.

## [7.1.0] - 2026-12-05
### Added
- Preferences backups, restore and a Reset preferences option in Settings → General, for looks, which buttons and tabs show and in what order, and their names and glyphs, apart from sites and other settings.

## [7.0.0] - 2026-12-05
### Added
- Ghostify 7: factory reset in Settings → General, for settings only (sites, settings, preferences, API keys) or settings and data, after a snapshot that can undo it.

## [6.1.0] - 2026-12-05
### Added
- Settings → General → Backups downloads a settings backup (sites, settings and preferences, never API keys), and Restore from file takes it back.
### Changed
- Snapshots also keep the Grab panel's dock, Show hidden and AI paused.
### Fixed
- After a restore, built-in sites get this version's feeds and pages at once, not at the next browser start.

## [6.0.0] - 2026-12-05
### Added
- Ghostify 6: the popup's tabs, the page card's buttons, action menus, the bulk bar and the Ghostify page's tabs show each action's and tab's glyph.
### Changed
- The app's action and tab icons are the glyphs you pick; Ghostify's ghost stays the colored sticker.

## [5.7.0] - 2026-12-05
### Added
- A glyph picker: Ghostify's drawn glyphs, or any emoji or symbol found by name (star, arrow, eye…) or pasted.
- **Settings → Actions** picks each action's glyph, and **Settings → Tabs** each tab's (Inbox too); a glyph can have its own colors.
### Changed
- **Settings → Appearance → Ghost button** picks the ghost button's glyph with the same picker, any emoji or symbol too.

## [5.6.0] - 2026-12-05
### Added
- Each action has its own glyph on the ghost button's tray and pins: Bookmark a bookmark, Bookmark only a bookmark with an eye, Later a clock, Snooze an alarm clock, View an eye; Ghostify and actions of your own show the ghost button's glyph.
- Sixteen drawn glyphs in the ghost's style; **Settings → Appearance → Ghost button** can give the ghost button any of them.
### Changed
- With **Show hidden** on, each hidden post's undo button shows its list's glyph.

## [5.5.0] - 2026-12-05
### Added
- Tabs of your own: **Settings → Tabs → New tab** makes one, and deleting it moves its posts to a tab you pick.
- An action's **Add to a tab** step picks any tab, yours too, so an action of your own can fill a tab of your own.
### Changed
- The page card names a page's list as you named it, and fills the action that adds to that list.
### Fixed
- After restoring a backup, posts in a tab that no longer exists move to Ghostified.

## [5.4.0] - 2026-12-05
### Added
- **Settings → Tabs** orders the popup's tabs, Inbox too, and turns them on or off: the first three show, the rest are under **More**.
- Rename any list (Bookmarked, Ghostified, Later, Snoozed, Viewed); the new name shows in the popup, on the Ghostify page and on Show hidden labels.
### Changed
- The popup's tabs default to Inbox, Bookmarked, Ghostified, then Later and Snoozed under More; Viewed can be added back in Settings → Tabs.
- The popup and the Ghostify page open on the popup's first tab, and the Ghostify page lists the popup's tabs first.

## [5.3.0] - 2026-12-05
### Added
- **Settings → Actions → Popup buttons** picks and orders the popup's page buttons from any enabled action, custom ones too: the first three are buttons, the rest are under **More**.
- Ghostify can be in the long-press tray, and is by default.
- A name too long for a popup button is cut, with the full name on hover.
### Changed
- The page buttons and the tray share one default order: Bookmark, Ghostify, Later, Snooze (Bookmark only and View can be added). A tray left as the old default gets the new one.
- The page card runs actions, so saving a page does what the action does; Snooze is under More, and the icons match the action menus.

## [5.2.1] - 2026-12-04
### Fixed
- With **Show hidden** on, hovering or clicking a veiled post no longer reaches the post's links underneath.

## [5.2.0] - 2026-12-04
### Added
- **Settings → Appearance → Veil**: the Show hidden veil's tint colour and opacity, blur and colour of the post behind, border, corners and outer shadow, with presets and a live preview, for all sites or one.
### Fixed
- A veiled post's undo label lines up with its button, so it stays inside the post.

## [5.1.1] - 2026-12-04
### Fixed
- With **Show hidden** on, the veil stays on its post on every site (DEV's signed-in feed included) and above the post's own parts, with nothing run on scroll.
- A veiled post's undo button sits in its veil, so it stays on the post when the page reflows.

## [5.1.0] - 2026-12-03
### Added
- A built-in **View** action (in the default tray) hides a post, keeps it in the new **Viewed** list and opens it in a new tab.
- A **Viewed** tab on the Ghostify page and under the popup's **More**.
- Action steps that open a post's link in its tab, a new tab or a new window, or copy it as a URL, a Markdown link or its title and URL.

## [5.0.1] - 2026-12-03
### Fixed
- The popup's page card shows the page you're on after moving around single-page sites like YouTube and DEV, not the first page you opened.

## [5.0.0] - 2026-12-03
### Added
- The popup's page card keeps the open page in Bookmarked, Later, Snoozed or Ghostified, on any site; a page a feed shows shares its post's record, and **Offline copy** also keeps its article.
- Settings → General sets whether the page card keeps an offline copy by default.

### Changed
- The popup is 420 px wide, so the page card's buttons fit their labels.
- Uses feedgrab 0.10.0, which tells a feed page, a post of a feed and a plain page apart.

## [4.5.0] - 2026-12-03
### Added
- Groundwork for keeping the open page from the popup: a page can be stored in any list, also from sites that are not set up, sharing one record with its feed item, with an optional offline copy of its article.

### Changed
- Tests and builds check the Node and Bun versions first, and say which to install.

## [4.4.2] - 2026-12-02
### Fixed
- With Show hidden on, the veil covers only its post: it stays under the site's header and menus and scrolls with the post without lagging.
- The ghost button, its tray and pinned buttons scroll with their post without lagging, and hide under the site's header with it.

## [4.4.1] - 2026-12-02
### Fixed
- With Show hidden on, a hidden post's list label shows once, on its unghostify button, not twice.
- The Bookmark only button sits at the ghost button's spot, like other action buttons.

## [4.4.0] - 2026-12-02
### Added
- With Show hidden on, each hidden post has a button at the ghost button's spot, labelled with its list, that unghostifies it, with Undo.

### Changed
- While the tray is open, the ghost button is a grey × titled "Hide actions" instead of the ghost.
- Unghostifying from a page can be undone, restoring the post as it was.

## [4.3.0] - 2026-12-01
### Added
- Labels can sit above (default) or below their buttons, at a distance of 0–16 px, for all sites or one.
- Flip at the edge: a label moves to the other side when the window edge leaves no room; it can be turned off.

## [4.2.0] - 2026-12-01
### Added
- Label presets (Midnight ring, Light glass, Ghost violet, High contrast), an outline, a shadow and a frosted backdrop for tray and pin labels.
- A label look per site, like the ghost button's look.

### Changed
- Labels have a new default look, Midnight ring, that reads on light, dark and busy pages.
- Label settings moved from Settings → Actions to Settings → Appearance → Labels; a label you set there before carries over.

## [4.1.1] - 2026-12-01
### Changed
- The Ghostify page's tabs follow the popup: Inbox, Bookmarked, Ghostified, Later, Snoozed; it opens on Inbox.
- "Bookmarks" is now "Bookmarked" wherever the list is named.

## [4.1.0] - 2026-12-01
### Added
- Popup tabs: Inbox, Bookmarked and Ghostified, with Later and Snoozed under More, each with counts and card actions with Undo.
- Show hidden: a popup button that shows every hidden post on every open page under the Ghostify veil until clicked again.

### Changed
- The veil labels each hidden post with its list (Ghostified, Bookmarked, Later, Snoozed), after the Ghostify icon.
- Popup cards show their actions on hover, in a row under the title.

## [4.0.4] - 2026-11-30
### Fixed
- Tray buttons highlight the feed item they act on, like the ghost button.

## [4.0.3] - 2026-11-30
### Changed
- Tray buttons keep an even gap: their labels float above them and show only on hover or keyboard focus.
- On touch screens, the first tap on a tray or pinned button shows its label and selects it; the next tap runs it.

## [4.0.2] - 2026-11-30
### Fixed
- The toolbar icon is clear at small sizes: the same ghost and tile, redrawn for 16 and 32 px.

## [4.0.1] - 2026-11-30
### Fixed
- With the action tray open, hovering another feed item moves the ghost button and the tray to that item.

## [4.0.0] - 2026-11-29
### Added
- **Settings → Actions**: rename, turn off, reset, duplicate, delete and create actions; add, order and remove their steps, set step options, and run steps in order or in the background.
- Choose the long-press tray's buttons and order, for all sites or per site; style its labels with a preview.
- Set how many items Inbox shows and how long a long press is.
- A guide for adding atomic actions (`src/actions/atomic/README.md`).

## [3.3.0] - 2026-11-29
### Added
- **Inbox**: the first 5 items of Later; deal with one (Bookmark, Ghostify, Snooze, Later again or Unghostify) and the next comes in.
- Put Later in your own order: drag an item's handle (or use the arrow keys on it), or Move to top / Move to bottom.
- Select items on any tab (or all shown) and run any action, or Unghostify, on all of them, with Undo.

## [3.2.0] - 2026-11-29
### Added
- Long-press the ghost button (or right-click it, or press an arrow key) for a tray of more ghost buttons with labels: Bookmark, Bookmark only, Later and Snooze by default. It opens away from the post's edge and flips when there's no room.
- Bookmark only pins its button on the post, always visible; click it to remove the bookmark.
- Every tray action has an Undo.

## [3.1.0] - 2026-11-29
### Added
- Actions: each ghost button runs a top-level action made of small atomic actions (hide, add to a tab, snooze, AI summary, AI index), run in order or in the background.
- Built-in actions Ghostify, Bookmark (+ hide), Bookmark only, Later and Snooze; the Ghostify page runs any of them on an item, with Undo.
- A **Bookmarks** tab; Bookmark only leaves the item on the site.

### Changed
- Ghostify hides an item and keeps it in Ghostified without AI work; Bookmarks and Later get the summaries, tags and semantic index.
- Items you ghostified before 3.1 are Bookmarks now (they had AI work); items hidden by an auto rule stay in Ghostified.
- A snooze that ends unghostifies the item, so it shows on the site again; items snoozed before 3.1 come back as hidden bookmarks.

### Removed
- The Back from snooze list.

## [3.0.0] - 2026-11-29
### Added
- Ghost button animations, chosen per look: Pulse glow or Spin-in while it's shown, Poof or Squash when you click it; previews in Settings play them.
- An **Item mist** switch to turn off the item's glow and fade around ghostifying.

### Changed
- Ghost button animations are off by default; the old rise-in, float and poof play only if you pick them.

## [2.2.0] - 2026-11-29
### Added
- Style the ghost button in Settings → Appearance: glyph (ghost or 👻), size, resting opacity, roundness, solid or gradient background, border, ghost and face colors, outer and inner shadows, and hover glow.
- Presets (Classic, High contrast, Light glass, Midnight, Neon) and live previews on a light page, a dark page and a photo.
- Any site can have its own look, like its own position.

### Changed
- Appearance has one "Applies to" picker for the ghost button's position and look.

## [2.1.0] - 2026-11-29
### Changed
- A new icon: a friendly waving ghost on a glowing violet tile, the same in the toolbar, the popup, the Ghostify page, Settings and the Grab panel, on every OS.
- The ghost button and Ghostify's small ghosts use the new ghost instead of the 👻 emoji.

## [2.0.0] - 2026-11-27
### Added
- **Load full content** also fills in what the feed didn't show: a video's or episode's player, the author, the date and an image (feedgrab 0.8 reads the item's page).
- **Find the player on the page** for video and audio items that have none.

### Changed
- The Reader's article comes from feedgrab's article extraction (Readability) and is sanitized by Ghostify as before.
- YouTube videos show their poster and play on YouTube in a small window, since YouTube's player refuses to run inside extensions.
- feedgrab 0.8.0.

## [1.12.0] - 2026-11-27
### Added
- The Grab panel: Feeds, Content and Save steps with advanced options folded away, light and dark, docked left, right or bottom (resizable) or in its own window.
- The Content step shows what a feed holds, a preview of the sample item and every attribute with its coverage; pick any attribute on the page or give it a selector.
- Settings → Sites edits each feed's content type and attribute selectors, checked against the saved sample.
- Saving a site can ask once to keep thumbnails from its image hosts.

### Removed
- The four separate picker panels (feedgrab's overlay, post link, structure and view choosers); their options live in the Grab panel.

## [1.11.0] - 2026-11-27
### Added
- The viewer shows each kind its own way: a player for videos and audio (direct files or the site's player), the image large with a lightbox, PDFs in the browser's viewer, and a post's own text from the feed.
- **Play on site** opens the original in a small window when a site's player won't play inside Ghostify.
- Local thumbnails (up to 64 KB each) once a site's image hosts are allowed in Settings → Sites; backups leave them out.

## [1.10.0] - 2026-11-27
### Added
- Ghostified items know what they are: post, image, video, audio or PDF (from feedgrab), with their playable attributes (provider, player link, poster, duration) and images.
- Cards show a kind badge and a video's or episode's duration; the Ghostify page filters by kind.

### Changed
- feedgrab 0.7.0 reads every item's title, author, date, text and images; Ghostify no longer has its own extractor, and dev.to's author is a feedgrab field rule.

## [1.9.0] - 2026-11-12
### Added
- Query parameters ignored across a whole site (like YouTube's `pp`): unticking one when adding or editing selectors applies to every page of the site, and **Only this feed** keeps a feed's own choice. Settings → Sites lists and edits the site's ignored parameters and shows which feeds have their own.
- A banner on the Ghostify page offers to update Ghostified items to a site's new query parameter choice, so they stay hidden; it takes a snapshot first.
- New Ghostified items remember which feed they came from.

### Changed
- feedgrab 0.5.0. Its feed panel (the picker's first step) can be dragged and collapsed and opens where you left it, and **Feed N** scrolls to that feed's first post.

## [1.8.0] - 2026-11-12
### Added
- Backups in Settings → General: download a data backup of your Ghostified items, or take full snapshots (everything but API keys) and restore one in one click. A snapshot is taken before every restore.
- Ghostified posts show blurred and labelled while you add or edit a site's selectors, so a feed of only ghostified posts can still be found.

### Changed
- The picker's panels can be dragged by their header (or moved with the arrow keys) and collapsed, show their step, follow dark mode, and open where you last left them on that site.

## [1.7.0] - 2026-11-11
### Added
- Choose a sample post (not an ad or a heading) when adding a site or editing its selectors; post-link suggestions come from it.
- Post structure: the parts every post has, suggested from the sample post as required or optional. The ghost button skips items without a required part, and you can edit the parts in Settings → Sites.
- A notice when no post on a page has the saved structure.

### Changed
- feedgrab 0.4.1.
- Feed samples keep up to four posts, including the sample post, and Settings checks edits against the sample post instead of the first one.

## [1.6.0] - 2026-11-11
### Added
- Choose which query parameters of a post link identify the post, when adding a site or editing its selectors.

### Changed
- feedgrab 0.3.0.

## [1.5.4] - 2026-11-11
### Changed
- UI labels and messages say "Ghostified" and "Unghostify" instead of "Ghosted" and "Unghost".

## [1.5.3] - 2026-11-06
### Fixed
- The Ghostify page remembers whether Semantic search is on after it's closed and reopened.

## [1.5.2] - 2026-11-06
### Fixed
- One in-browser model failing to load no longer makes every other model (and semantic search) fail with the same error until the browser restarts.
- No more "Extension context invalidated" errors on open pages after Ghostify is reloaded or updated.
- Gemma 3 270M is offered on the GPU (WebGPU) only, since it can't run on the CPU; models a device can't run now say so.

## [1.5.1] - 2026-11-06
### Added
- Sort the Ghostify page by date ghostified or relevance to the search (by date without one), descending, ascending or random. The choice is remembered.

## [1.5.0] - 2026-11-05
### Added
- Choose which link in a post is its URL when adding a site: pick from the suggested links (the best one is preselected) or edit the selector. Suggestions are ranked across the feed's posts, so x.com suggests the post, not the author or a photo.
- Edit a page's post link (suggestion or selector) in **Settings → Sites**.
- **Settings → Sites** checks edited selectors against a small saved sample of each feed (two posts, at most 20 KB, kept on this device and never exported). It shows how many posts they find and where the first one links, and warns without blocking when the sample can't confirm an edit.
- Samples are saved when you add a site and refreshed from the page when missing or older than 30 days.

### Changed
- Ghostify recognises posts by their post link (feedgrab `permalink`), so changing a page's post link can make posts ghostified there show again.
- Requires feedgrab 0.2.0.

### Fixed
- Posts without a linked heading (such as on x.com) saved the author's profile link instead of the post's.
- On sites without time-stamp or heading links, posts by the same author could share an id, so one was dropped or ghostifying one hid both.

## [1.4.5] - 2026-11-04
### Added
- Edit a site's pages by hand in **Settings → Sites**: path pattern, view, and each feed's container and item selectors (CSS or XPath), checked before saving.
- **Restore built-in settings** for built-in sites (pages, selectors and login indicator; you choose whether to keep pages you added), and a restore button on each edited built-in page. Built-in pages are marked **built-in**.

## [1.4.4] - 2026-11-04
### Changed
- **Settings → Sites** is a searchable list; each site's settings open on their own page with a breadcrumb, and the browser Back button returns to the list.

## [1.4.3] - 2026-11-04
### Changed
- **Open original** in the viewer (Overview and Reader tabs) is a regular link, so middle-click, Ctrl/Cmd-click and "Copy link" work.

## [1.4.2] - 2026-11-04
### Changed
- The viewer's Overview tab has an **Open original** button (opens the post in a new tab) in place of **Read here**.

## [1.4.1] - 2026-11-04
### Added
- Per-site ghost button placement in Settings → Appearance (**Applies to**); other sites keep the all-sites position.

## [1.4.0] - 2026-11-04
### Added
- Move the ghost button to any corner of a post, with its own margins, in Settings → Appearance.
- About Ghostify card in Settings → General.

## [1.3.5] - 2026-11-04
### Fixed
- dev.to logged-in feed works on every home tab (Discover, Following, Curated, Latest, Top and the rest), not just `/`.

## [1.3.4] - 2026-11-04
### Changed
- The 👻 emoji is the Ghostify icon everywhere.

## [1.3.3] - 2026-11-04
### Fixed
- dev.to feed items can be ghostified in the logged-in view.

## [1.3.2] - 2026-11-02
### Fixed
- dev.to stories from deep infinite scroll (and after navigating back) get the ghost button.

## [1.3.1] - 2026-11-01
### Fixed
- Tabs left orphaned by an extension reload offer a page reload instead of failing to ghostify.

## [1.3.0] - 2026-11-01
### Added
- Hover ghost with a haunting aura, and a mist-away animation when a post is ghostified.

## [1.2.1] - 2026-11-01
### Fixed
- dev.to infinite-scroll stories get the ghost button.
- Built-in site selectors refresh when the extension updates.

## [1.2.0] - 2026-11-01
### Added
- In-browser AI models (Transformers.js), downloadable and testable from Settings → AI.
- Undo for unghosting, paged lists (**Show more**), and a confirmation before deleting a site.

### Changed
- In-browser models are the default AI provider; rule checks use a zero-shot classifier.
- Faster item lists, search reads only the current model's vectors, and page watchers are throttled.
- Settings stay in sync across pages; drawers handle focus.

### Security
- The background checks message senders and validates drafts and imported sites.
- Full-content loads are capped (5 MB, 20 s), model listings time out, and the extension sets an explicit CSP.

## [1.1.0] - 2026-11-01
### Added
- AI activity log with pause, resume and stop for each job or all at once.
- Custom prompts in Settings → Prompts.
- Viewer with Reader (**Load full content**) and **Ask AI** tabs.

### Changed
- Redesigned viewer and settings.

## [1.0.5] - 2026-11-01
### Added
- Tev1 (0.8b, 4b) as an Ollama decision model.

### Fixed
- Double clear button in the search box.

## [1.0.4] - 2026-11-01
### Changed
- Decision model answers are cached per item, skipping repeat calls.

## [1.0.3] - 2026-11-01
### Added
- Pick AI models from each provider's model list, grouped by type.
- d1-omni and Jev System One decision models.

## [1.0.2] - 2026-11-01
### Fixed
- The ghost button stays visible over hover preview overlays (e.g. YouTube).

## [1.0.1] - 2026-11-01
### Added
- Search index builds in the background, with live progress.
- Ollama setup guide in the README.

[Unreleased]: https://github.com/SweaDev/ghostify/compare/v10.0.0...HEAD
[10.0.0]: https://github.com/SweaDev/ghostify/compare/v9.1.2...v10.0.0
[9.1.2]: https://github.com/SweaDev/ghostify/compare/v9.1.1...v9.1.2
[9.1.1]: https://github.com/SweaDev/ghostify/compare/v9.1.0...v9.1.1
[9.1.0]: https://github.com/SweaDev/ghostify/compare/v9.0.0...v9.1.0
[9.0.0]: https://github.com/SweaDev/ghostify/compare/v8.0.0...v9.0.0
[8.0.0]: https://github.com/SweaDev/ghostify/compare/v7.4.1...v8.0.0
[7.4.1]: https://github.com/SweaDev/ghostify/compare/v7.4.0...v7.4.1
[7.4.0]: https://github.com/SweaDev/ghostify/compare/v7.3.2...v7.4.0
[7.3.2]: https://github.com/SweaDev/ghostify/compare/v7.3.1...v7.3.2
[7.3.1]: https://github.com/SweaDev/ghostify/compare/v7.3.0...v7.3.1
[7.3.0]: https://github.com/SweaDev/ghostify/compare/v7.2.0...v7.3.0
[7.2.0]: https://github.com/SweaDev/ghostify/compare/v7.1.0...v7.2.0
[7.1.0]: https://github.com/SweaDev/ghostify/compare/v7.0.0...v7.1.0
[7.0.0]: https://github.com/SweaDev/ghostify/compare/v6.1.0...v7.0.0
[6.1.0]: https://github.com/SweaDev/ghostify/compare/v6.0.0...v6.1.0
[6.0.0]: https://github.com/SweaDev/ghostify/compare/v5.7.0...v6.0.0
[5.7.0]: https://github.com/SweaDev/ghostify/compare/v5.6.0...v5.7.0
[5.6.0]: https://github.com/SweaDev/ghostify/compare/v5.5.0...v5.6.0
[5.5.0]: https://github.com/SweaDev/ghostify/compare/v5.4.0...v5.5.0
[5.4.0]: https://github.com/SweaDev/ghostify/compare/v5.3.0...v5.4.0
[5.3.0]: https://github.com/SweaDev/ghostify/compare/v5.2.1...v5.3.0
[5.2.1]: https://github.com/SweaDev/ghostify/compare/v5.2.0...v5.2.1
[5.2.0]: https://github.com/SweaDev/ghostify/compare/v5.1.1...v5.2.0
[5.1.1]: https://github.com/SweaDev/ghostify/compare/v5.1.0...v5.1.1
[5.1.0]: https://github.com/SweaDev/ghostify/compare/v5.0.1...v5.1.0
[5.0.1]: https://github.com/SweaDev/ghostify/compare/v5.0.0...v5.0.1
[5.0.0]: https://github.com/SweaDev/ghostify/compare/v4.5.0...v5.0.0
[4.5.0]: https://github.com/SweaDev/ghostify/compare/v4.4.2...v4.5.0
[4.4.2]: https://github.com/SweaDev/ghostify/compare/v4.4.1...v4.4.2
[4.4.1]: https://github.com/SweaDev/ghostify/compare/v4.4.0...v4.4.1
[4.4.0]: https://github.com/SweaDev/ghostify/compare/v4.3.0...v4.4.0
[4.3.0]: https://github.com/SweaDev/ghostify/compare/v4.2.0...v4.3.0
[4.2.0]: https://github.com/SweaDev/ghostify/compare/v4.1.1...v4.2.0
[4.1.1]: https://github.com/SweaDev/ghostify/compare/v4.1.0...v4.1.1
[4.1.0]: https://github.com/SweaDev/ghostify/compare/v4.0.4...v4.1.0
[4.0.4]: https://github.com/SweaDev/ghostify/compare/v4.0.3...v4.0.4
[4.0.3]: https://github.com/SweaDev/ghostify/compare/v4.0.2...v4.0.3
[4.0.2]: https://github.com/SweaDev/ghostify/compare/v4.0.1...v4.0.2
[4.0.1]: https://github.com/SweaDev/ghostify/compare/v4.0.0...v4.0.1
[4.0.0]: https://github.com/SweaDev/ghostify/compare/v3.3.0...v4.0.0
[3.3.0]: https://github.com/SweaDev/ghostify/compare/v3.2.0...v3.3.0
[3.2.0]: https://github.com/SweaDev/ghostify/compare/v3.1.0...v3.2.0
[3.1.0]: https://github.com/SweaDev/ghostify/compare/v3.0.0...v3.1.0
[3.0.0]: https://github.com/SweaDev/ghostify/compare/v2.2.0...v3.0.0
[2.2.0]: https://github.com/SweaDev/ghostify/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/SweaDev/ghostify/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/SweaDev/ghostify/compare/v1.12.0...v2.0.0
[1.12.0]: https://github.com/SweaDev/ghostify/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/SweaDev/ghostify/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/SweaDev/ghostify/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/SweaDev/ghostify/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/SweaDev/ghostify/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/SweaDev/ghostify/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/SweaDev/ghostify/compare/v1.5.4...v1.6.0
[1.5.4]: https://github.com/SweaDev/ghostify/compare/v1.5.3...v1.5.4
[1.5.3]: https://github.com/SweaDev/ghostify/compare/v1.5.2...v1.5.3
[1.5.2]: https://github.com/SweaDev/ghostify/compare/v1.5.1...v1.5.2
[1.5.1]: https://github.com/SweaDev/ghostify/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/SweaDev/ghostify/compare/v1.4.5...v1.5.0
[1.4.5]: https://github.com/SweaDev/ghostify/compare/v1.4.4...v1.4.5
[1.4.4]: https://github.com/SweaDev/ghostify/compare/v1.4.3...v1.4.4
[1.4.3]: https://github.com/SweaDev/ghostify/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/SweaDev/ghostify/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/SweaDev/ghostify/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/SweaDev/ghostify/compare/v1.3.5...v1.4.0
[1.3.5]: https://github.com/SweaDev/ghostify/compare/v1.3.4...v1.3.5
[1.3.4]: https://github.com/SweaDev/ghostify/compare/v1.3.3...v1.3.4
[1.3.3]: https://github.com/SweaDev/ghostify/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/SweaDev/ghostify/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/SweaDev/ghostify/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/SweaDev/ghostify/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/SweaDev/ghostify/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/SweaDev/ghostify/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/SweaDev/ghostify/compare/v1.0.5...v1.1.0
[1.0.5]: https://github.com/SweaDev/ghostify/compare/v1.0.4...v1.0.5
[1.0.4]: https://github.com/SweaDev/ghostify/compare/v1.0.3...v1.0.4
[1.0.3]: https://github.com/SweaDev/ghostify/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/SweaDev/ghostify/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/SweaDev/ghostify/compare/v1.0.0...v1.0.1
