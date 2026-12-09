# Ghostify

Ghostify is a browser extension (Chrome and Firefox) for feeds that keep showing you the same posts, or posts you probably want to deal with later. Hover a post, click the ghost, and it disappears from the site's feed. Ghostify keeps a copy so you can find them again later, snooze them, read later, run AI models on them, and many more interesting features are coming up!

## Updates
Latest: [**v7.3.2**](https://github.com/SweaDev/ghostify/tree/v7.3.2) ([release](https://github.com/SweaDev/ghostify/releases/tag/v7.3.2))

- **Queue** a post and find it in the new **Queued** tab, grouped by the day you queued it with Today on top; Queued takes Inbox's place, first in the popup (v7.3).
- The popup's eye button is a menu: hidden posts stay **Hidden**, show **Blurred** under their veil (what Show hidden did), or show in full with **Showing hidden**, with just an undo icon (v7.2).
- Back up, restore or reset just your **preferences** (looks, which buttons and tabs show and in what order, their names and glyphs) in **Settings → General**, apart from sites and other settings (v7.1).
- Ghostify 7: **Factory reset** in **Settings → General**, for your settings only or your settings and data, and a settings backup of its own next to the data backup; a snapshot taken first undoes a reset or restore (v6.1, v7.0).
- Ghostify 6: every action and tab has its own glyph (a bookmark, a clock, an eye…) in the tray, on pins, in the popup and on the Ghostify page; pick any drawn glyph or any emoji or symbol by name, with its own colors, for each action, each tab and the ghost button (v5.6, v5.7, v6.0).
- Make tabs of your own in **Settings → Tabs** and fill them with your actions' **Add to a tab** step (v5.5).
- Order, turn off and rename the popup's tabs in **Settings → Tabs**: three show, the rest are under More (v5.4).
- Pick and order the popup's page buttons from any action, custom ones too (three, then More), and put Ghostify in the tray; both start as Bookmark, Ghostify, Later, Snooze (v5.3).
- The **Blurred** veil stays on its post on every site, and its look is yours in **Settings → Appearance → Veil**, with presets, for all sites or one (v5.1.1, v5.2).
- A **View** action opens a post in a new tab and keeps it in the new **Viewed** list; new steps open a post's link (in its tab, a new tab or a new window) or copy it (v5.1).
- Ghostify 5: keep the page you're on in Bookmarked, Later, Snoozed or Ghostified from the popup's page card, on any site, with an optional offline copy (v5.0).
- With hidden posts **Blurred**, each one has a labelled button that unghostifies it, with Undo; an open tray's ghost button turns into a clear × (v4.4).
- Tray labels read on any page, with presets, an outline, a shadow, a frosted backdrop, and a place above or below the buttons at your distance, in **Settings → Appearance → Labels**, for all sites or one (v4.2, v4.3).
- The popup has tabs for your lists (the first three, the rest under More), and a **Show hidden** button that shows hidden posts on the page under a labelled veil (v4.1).
- Evenly spaced tray buttons whose labels show on hover, or on the first tap on touch screens (v4.0.3).
- Ghostify 4: make the ghost button yours in Settings → Actions: edit, create, turn off and order actions and their steps, pick the tray per site, and style its labels (v4.0).
- Later in your own order, and actions on many items at once (v3.3).
- Long-press the ghost button for labeled Bookmark, Bookmark only, Later and Snooze buttons; Bookmark only pins its button on the post (v3.2).
- Actions: Ghostify, Bookmark, Bookmark only, Later and Snooze, each made of small steps; a Bookmarks tab; Ghostified items get no AI work, and your earlier ghosts are Bookmarks now (v3.1).
- Ghostify 3: a friendly new ghost, a ghost button styled your way, and optional hover and click animations (v3.0).
- Style the ghost button so it stands out on any theme or thumbnail: colors, gradient, border, shadows, glow, size and presets, for all sites or per site (v2.2).
- A new face: a friendly waving ghost is Ghostify's icon and its ghost button (v2.1).
- Ghostify 2: every ghost knows what it is and shows the way it's best seen; loading a post's page also finds its player, author and date (v2.0).
- A new Grab panel adds sites in three tidy steps, shows what each feed holds and lets you pick any attribute; dock it or open it in its own window (v1.12).
- Watch, listen to, view or read each ghost in the viewer, and keep small local thumbnails (v1.11).
- Every ghost knows whether it's a post, image, video, audio or PDF; cards show the kind and a video's length, and you can filter by kind (v1.10).
- Ignore a query parameter (like YouTube's `pp`) on every page of a site, and update already Ghostified posts to match (v1.9).
- Back up your Ghostified posts, or take full snapshots and restore one in one click; the picker's panels can be dragged out of the way, and ghostified posts show blurred while you edit selectors (v1.8).
- Pick a typical sample post and the parts every post has; the ghost button skips ads and headings that lack them (v1.7).
- Choose which query parameters of a post link identify the post, e.g. YouTube's `v` but not `pp` (v1.6).
- In-browser AI models keep working after one fails to load (v1.5.2).
- Sort your ghosts by date, relevance or at random, ascending or descending; the choice is remembered (v1.5.1).
- Choose which link identifies a post (x.com posts keep their own URL), and check selector edits against a saved sample of each feed (v1.5).
- Edit any site's page selectors by hand, and restore built-in sites to how Ghostify ships them (v1.4.5).
- Move the ghost button to any corner of a post, for all sites or per site (v1.4).
- dev.to works logged in on every home tab (v1.3).
- AI runs in your browser by default, with no GPU, Ollama or API key needed (v1.2).
- Read full posts and ask AI about them in the viewer; every AI job can be paused or stopped (v1.1).

See [CHANGELOG.md](CHANGELOG.md) for every release.

## Features
- **The dev.to home feeds, logged in or out** (Relevant `/`, Latest `/latest`, Top `/top/*`, and when logged in also `/discover`, `/following`, `/following/latest`, `/curated` and `/latest_less_filtered`) are recognized automatically, through [feedgrab](https://github.com/SweaDev/feedgrab).
- **The ghost button** shows on the post under your pointer. Clicking it ghostifies the post (hides it and keeps it in Ghostified), and an **Undo** toast lets you take it back. **Long-press** it (or right-click it, or press an arrow key while it has focus) for a tray of more ghost buttons: **Queue**, **Bookmark**, **Ghostify**, **Later** and **Snooze** (add **Bookmark only**, **View** or your own in **Settings → Actions**). Each shows its action's glyph in the ghost button's look: a stack (Queue), a bookmark, a bookmark with an eye (Bookmark only), a clock (Later), an alarm clock (Snooze), an eye (View); Ghostify shows the ghost button's own. Pick any glyph, Ghostify's drawn ones or any emoji or symbol found by name, with its own colors if you like, for each action in **Settings → Actions**, each tab in **Settings → Tabs**, and the ghost button in **Settings → Appearance**; the popup and the Ghostify page show them too. Hover one to see its label; on a touch screen, the first tap shows the label and the next runs it. While the tray is open the ghost button turns into a grey **×** that hides the tray again. The tray opens away from the post's edge. Bookmark only leaves the post on the site with its button pinned on it; click the pinned button to remove the bookmark. If it covers something on a site, move it in **Settings → Appearance** to any corner of the post, with its distance from the edges in px, for all sites or just one. Its look is yours too: start from a preset (Classic, High contrast, Light glass, Midnight, Neon) and tune its colors, gradient, border, shadows, glow, size and opacity while previews show it on a light page, a dark page and a photo. Animations are off until you pick one: Pulse glow or Spin-in while it's shown, Poof or Squash on click; **Item mist** (the item's glow and fade) can be turned off too. The tray's **labels** have their own look in **Settings → Appearance → Labels**, for all sites or one: start from a preset (Midnight ring, Light glass, Ghost violet, High contrast), then set the text, background, outline, corner radius, shadow and a frosted backdrop, put them above or below the buttons at a distance you choose (they flip to the other side at the window edge, unless you turn that off), or turn labels off.
- **Ghostified posts stay hidden** when you reload, and also when they come back later through infinite scroll.
- **The popup** has tabs for **Queued**, **Bookmarked** and **Ghostified**, and **Later** and **Snoozed** under **More**, each with its count. **Settings → Tabs** orders them, turns them on or off (Viewed is off at first) and renames the lists; **New tab** makes a tab of your own (an action's **Add to a tab** step fills it), and deleting one moves its posts to a tab you pick; the first three show, the rest are under More, and the popup opens on the first. Hover a post to act on it (queue, bookmark, ghostify, later, snooze, open the original or unghostify, with Undo), or open the full Ghostify page.
- **Keep the open page**: the popup's page card shows the page in the current tab (its picture, title, kind, and whether it is a post of a feed or a feed page) with its actions: **Queue**, **Bookmark**, **Ghostify**, and **Later** and **Snooze** (pick a time) under **More**. Any action can be a button, your own too, in the order you set in **Settings → Actions → Popup buttons**: the first three are buttons, the rest are under More. It works on any web page, also on sites you haven't added. The action the page is in shows filled, named after its list (or the snooze time); click it to remove the page (with **Undo**), or another action to move it. A page that a feed shows as a post shares that post's record, so saving it also hides the post in the feed. Only its details are kept unless you tick **Offline copy**, which also keeps the page's article to read later; **Settings → General** sets that box's default.
- **Hidden posts**: the eye button in the popup opens a menu of three views of every post Ghostify hid, on every open page. **Hidden** (the default) keeps them off the page. **Blurred** shows each one blurred under a label with its list (Queued, Ghostified, Bookmarked, Later, Snoozed or Viewed), with a button where the ghost button sits, labelled with its list. **Showing hidden** shows them in full, and you can use them as usual, with just that button's icon. Click the button to unghostify the post (it shows normally again, with **Undo**). The button shows the view; Blurred and Showing hidden fill it so they're hard to forget. The ghost button keeps working on the other posts. The veil's look is yours in **Settings → Appearance → Veil**, for all sites or one: start from a preset (Violet mist, Frosted glass, Dim, Outline only), then set its tint colour and opacity, how much the post behind is blurred and keeps its colour, its border line, colour and width, its corners and an outer shadow.
- **The Ghostify page** has six tabs, the popup's first, in its order and with your names:
  - **Queued** is what you queued, with AI work too, grouped by the day you queued it, the latest first. **Today** is always there and says when nothing was queued today; other days show only when something was queued on them. Searching or filtering lists the matches without days.
  - **Bookmarked** is what you keep, hidden on the site or still shown there (**Bookmark only**), with AI summaries, tags and semantic search.
  - **Ghostified** is what you hid with the ghost button. It gets no AI work: it waits for you to decide what to do with each item.
  - **Later** is what you want to read, with AI work too, in your own order: drag an item's handle (or focus it and use the arrow keys), or **Move to top** / **Move to bottom**. New items go to the end.
  - **Snoozed** holds posts that show on the site again when the time is up.
  - **Viewed** is what you opened with **View**, with AI work too.

  Each item's buttons run the actions it isn't in yet (Queue, Ghostify, Bookmark, Bookmark only, Later, View, Snooze), with **Undo**. Tick items (or **Select all**) to run an action, or Unghostify, on all of them at once. Items you ghostified before v3.1 are in Bookmarked; items hidden by an auto rule stay in Ghostified.
- **Actions** are made of small steps (hide, add to a tab, snooze, open the link in its tab, a new tab or a new window, copy the link as a URL, a Markdown link or its title and URL, AI summary and tags, add to semantic search). Queue hides the item into Queued; Ghostify hides it into Ghostified; Bookmark hides it into Bookmarked; Bookmark only keeps it on the site; Later adds it to the end of Later; View hides it into Viewed and opens it in a new tab; Snooze hides it for 3 days.
- **Settings → Actions** makes them yours:
  - rename any action, turn it off, change its steps (add, order, remove, set their options such as Snooze's days, and whether the next step waits for one or it runs in the background), duplicate it, reset a built-in one, or create your own;
  - choose the popup's page buttons and their order (up to 8; the first three show, the rest are under More);
  - choose the tray's buttons and their order (up to 8, Ghostify too), for all sites or one site;
  - set how long a long press is.
- **Snooze** a post for 3 days, or until later today, tomorrow, the weekend, next week, or a date you choose (**Snooze until…**). The post stays hidden on the site, and when the time is up it is unghostified: it shows on the site again and leaves Ghostify.
- **Every ghost knows what it is**: a post, image, video, audio or PDF, recognized by [feedgrab](https://github.com/SweaDev/feedgrab). Cards show the kind and a video's or episode's length, and Ghostify keeps what's needed to play or view it later (the player link, poster and duration), never the media itself.
- **Thumbnails**: in **Settings → Sites**, allow Ghostify to fetch a site's images once and it keeps a small copy (up to 64 KB) of each item's image, so cards still show when the site's image links expire. Videos, audio and PDFs are never downloaded.
- **Search** your ghosts by keyword and **filter** them by site or kind. **Sort** them by date ghostified or relevance (to the search; by date without one), descending, ascending or random (**Shuffle again** reshuffles); the choice is remembered. Long lists load 50 at a time (**Show more**), and **Unghostify** on the Ghostify page has an **Undo**.
- **The viewer** opens when you click a post's title, thumbnail or excerpt. It has three tabs:
  - **Overview**: the post itself the way its kind is best seen (a player for videos and audio, the image large, the PDF in your browser's viewer, or the cover and the post's text as it was in the feed), plus the summary and tags. Players from sites that refuse to play inside Ghostify offer **Play on site**, which opens the original in a small window.
  - **Reader**: **Load full content** fetches the post and shows its main text inside Ghostify, without the site's ads and menus (the first time, you're asked to allow access to that site). It also fills in what the feed didn't show: a video's or episode's player, the author, the date and an image. **Reload** fetches it again. A video or audio item without a player offers **Find the player on the page**, which does the same. YouTube videos play on YouTube in a small window, because YouTube's player refuses to run inside extensions.
  - **Ask AI**: **Summarize** the full content, or ask your own questions about it. Answers stream in as they're written, and each one can be paused, resumed or stopped.

  Toolbar buttons open the original post in a new tab or a new window, open the viewer as its own page (which you can also move to a new window), or widen the panel. The popup can open Ghostify in a new window.
- **Add any site.** On a page with a feed, open the popup and click **Add this site**. Ghostify asks for access to that site only, and opens the **Grab panel**, docked at the side of the page. It follows your light or dark theme, keeps advanced options folded away until you open them, and has three steps:
  1. **Feeds**: [feedgrab](https://github.com/SweaDev/feedgrab) finds the feeds on the page and tells what each holds (posts, images, videos, audio, PDFs or mixed), with outlines on the page. Tick the ones to keep, or **Pick on the page** to point at one. *Advanced*: container and item selectors (CSS/XPath) and rules to skip items (selectors or plain-language AI rules).
  2. **Content**: the feed's type (detected, or set it yourself) and a typical **sample item** (step past ads and headings), with a preview of how it will look in Ghostify and each attribute feedgrab found: title, text, author, date, image, and for media the player, file, poster and length, each with how many items have it. **Pick** any attribute on the page to change where it comes from. *Advanced*: selectors and attribute sources for each attribute, the post link and which of its query parameters identify a post (for the whole site, or **Only this feed**), and the post structure (parts every post has; the ghost button skips items without them, like ads).
  3. **Save**: the pages the feeds apply to (`*` one path segment, `**` any) and the view (**any**, **logged in** or **logged out**, with an element only that view shows), and whether to keep small thumbnails.

  Dock the panel to the left, right or bottom (drag its edge to resize; Ghostify remembers it), or **open it in its own window**, like the browser's developer tools; the outlines stay on the page. **Edit selectors** in the popup reopens the panel on a site you already added. While it's open, hidden posts show blurred with a label of their list, so a feed you've fully ghostified can still be found.
- **Settings → Sites** lists your sites with a search box, and each site opens on its own page (with a breadcrumb back to the list). It lets you:
  - turn sites on or off and delete the ones you added;
  - list and edit the **ignored query parameters** of the whole site, and see which feeds have their own choice;
  - see and edit each page's path pattern, view, selectors, content type and attribute selectors (checked against the saved sample), post link with its query parameters (the site's choice, or **Only this feed**), and post structure (required and optional parts, or suggested from the saved sample); edits are checked against a saved sample of each feed, and edited built-in selectors are kept over Ghostify's updates;
  - restore a built-in site, or one edited built-in page, to how Ghostify ships it;
  - edit the login indicator;
  - export and import your sites as JSON.

  dev.to is built in. Its login indicator is `#nav-profile-image`, and its home feeds are set up for both the logged-in and logged-out views.
- **The view switches** as soon as you log in or out, without a reload.
- **The new-tab flavor** (`ghostify-newtab-*` zips) puts the Ghostify page on every new tab. Install either the regular flavor or the new-tab flavor, not both.
- **AI is optional and off by default.** Turn it on in **Settings → AI** and download the in-browser models (or pick another provider) to get:
  - **summaries and tags** for each ghostified post, written by the general model. Click a tag to filter by it.
  - **semantic search**: turn on **Semantic** next to the search box and describe what you remember.
  - **summaries of the full content and answers to your questions** in the viewer's **Ask AI** tab;
  - **auto-ghostify rules**: in **Settings → Sites**, write plain-language rules per site, such as "crypto hype" or "posts that are mostly self-promotion". The decision model checks new feed items against them and ghostifies the matches. Auto-ghostified posts are labelled with their rule. **Not this** brings a post back, and that rule never hides it again.
- **AI activity** (the pulse button in the Ghostify page header, or **Settings → AI activity**) lists every AI request: summaries, tags, indexing, rule checks, searches, model tests and questions. Expand a row to see its model, prompt, input, output and error. Each job can be paused, resumed or stopped, and **Pause all**, **Resume all** and **Stop all** act on everything at once. A pause lasts across browser restarts. While AI is paused, searches fall back to keywords and auto-ghostify rules don't run.
- **Settings → Prompts** lets you change what Ghostify asks the AI: the summary-and-tags prompt, the **Summarize** and **Ask** prompts, and the rule question sent to System One decision models. **Reset to default** restores the original prompt.
- **When a site's query parameter choice changes**, the Ghostify page shows how many Ghostified posts still use their old links (so they could show again on the site). **Update items** moves them to the new links, merging duplicates (the earliest one, the more active tab, all tags), after taking a snapshot. It never runs on its own.
- **Backups** (**Settings → General**): **Download data backup** saves your Ghostified posts as a file (without AI vectors or loaded full content); restoring one adds the posts you don't have and keeps your newer copies. **Download preferences backup** saves what you see (looks, which buttons and tabs show and in what order, their names and glyphs); restoring one applies it to the actions and tabs you have and leaves sites, AI settings and what actions do alone. **Download settings backup** saves your sites, settings and preferences; restoring one replaces them and keeps your posts and API keys. **Take snapshot** keeps everything (posts, AI data, sites, settings and preferences, but never API keys) inside Ghostify; **Restore** goes back to it in one click, and each snapshot can be downloaded and restored from the file later. Ghostify takes a snapshot before every restore, factory reset and update of item links, and keeps the last five automatic ones.
- **Factory reset** (**Settings → General**): **Reset preferences** puts only what you see back to how it was installed (your own actions and tabs keep their names and get the ghost button's glyph). **Reset settings** puts your sites, settings, preferences and API keys back to how they were installed and keeps your posts and AI data (posts in tabs of your own move to Ghostified). **Reset settings and data** also deletes every post, AI summary, read page, sample and thumbnail. Both keep your snapshots and downloaded AI models.
- Everything stays local in your browser (IndexedDB), with no account and no sync. With in-browser models or Ollama, AI stays on your machine too.

## AI setup
Each purpose (embeddings, general model, decision model) can use its own provider and model.

### In your browser (default)
Small open models run inside the browser with [Transformers.js](https://huggingface.co/docs/transformers.js) (ONNX Runtime Web). They need no GPU, no Ollama and no API key. No model ships with the extension and nothing downloads on its own: you choose what to download.

| Purpose | Default model | Download (CPU) | Alternatives |
|---|---|---|---|
| Embeddings (semantic search) | [MiniLM L6](https://huggingface.co/Xenova/all-MiniLM-L6-v2) | ~23 MB | BGE small (~34 MB), multilingual MiniLM L12 (~118 MB) |
| General (summaries, tags, Ask) | [SmolLM2 360M Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) | ~350 MB | SmolLM2 135M (~135 MB, for low-memory computers), Gemma 3 270M (~315 MB), Qwen2.5 0.5B (~495 MB) |
| Decision (auto-ghostify rules) | [DeBERTa v3 xsmall NLI](https://huggingface.co/Xenova/nli-deberta-v3-xsmall) | ~85 MB | MobileBERT MNLI (~26 MB) |

1. Open **Settings → AI** and turn on **Use AI**.
2. Click **Download** on each row, or **Download all** (about 460 MB for the defaults). The files come from Hugging Face once and stay in the browser's cache. Progress shows on each row, and downloads keep going if you close the settings page.
3. Click **Test** on each row. **Delete** removes a model's files.
4. Optional: under **In-browser models**, pick **GPU (WebGPU)** instead of **CPU** if your browser supports WebGPU. It is faster, but uses different model files, so download again.

Any Hugging Face ONNX repo works too: choose **Other…** in the model list and type its id (`owner/name`).

How it works and what to expect:
- Models run in a worker on an offscreen page (Chrome) or a hidden frame of the background page (Firefox). They stop after 10 idle minutes to free memory.
- A model needs roughly 10–15 times its file size in RAM while it runs. On a computer with 4 GB of RAM, choose SmolLM2 135M.
- Summaries take a few seconds per post on a laptop CPU. The viewer reads at most 6,000 characters of an article with in-browser models (24,000 with others).
- Rule checks use a zero-shot classifier ("This item is about …"), not a chat model. Short topics such as "crypto hype" or "an advertisement" work much better than long descriptions. The rule question in **Settings → Prompts** applies only to System One models.

### Local with Ollama
| Purpose | Default model |
|---|---|
| Embeddings (semantic search) | [`embeddinggemma-2`](https://ollama.com/library/embeddinggemma-2) |
| General (summaries, tags) | [`gemma4:e2b`](https://ollama.com/library/gemma4) |
| Decision (auto-ghostify rules) | [`d3:2b`](https://ollama.com/library/d3) (needs Ollama 0.40.9 or later) |

Any Ollama model with the `decision` capability (for example [`tev1:0.8b` or `tev1:4b`](https://ollama.com/library/tev1), or [`d1-omni`](https://ollama.com/library/d1-omni)) works as the decision model. So does an OpenRouter decision model such as [Jev](https://openrouter.ai/docs/guides/community/jev) (`typesafe/jev-1.14`). Ghostify sends these models System One requests (`/v1/systemone`); any other model gets a chat prompt.

1. Pull the models:
   ```sh
   ollama pull embeddinggemma-2
   ollama pull gemma4:e2b
   ollama pull d3:2b
   ```
2. Let Ollama accept requests from browser extensions. Without this step, the browser console shows a CORS error. Set `OLLAMA_ORIGINS` on the Ollama server that is actually running. If you changed the Ollama URL in Settings, set `OLLAMA_HOST` to the same host and port.
   - **Linux:** the installer runs Ollama as a systemd service, so setting the variable in a terminal has no effect. Run `sudo systemctl edit ollama` and add:
     ```ini
     [Service]
     Environment="OLLAMA_HOST=127.0.0.1:11434"
     Environment="OLLAMA_ORIGINS=chrome-extension://*,moz-extension://*"
     ```
     Then run `sudo systemctl restart ollama`.
   - **macOS:** run the commands below, then quit and reopen the Ollama app:
     ```sh
     launchctl setenv OLLAMA_HOST "127.0.0.1:11434"
     launchctl setenv OLLAMA_ORIGINS "chrome-extension://*,moz-extension://*"
     ```
   - **Windows:** add `OLLAMA_HOST` and `OLLAMA_ORIGINS` as user environment variables, then quit Ollama from the tray and start it again.
   - **No background service:** run
     ```sh
     OLLAMA_HOST=127.0.0.1:11434 OLLAMA_ORIGINS="chrome-extension://*,moz-extension://*" ollama serve
     ```

   To check, run `curl -i -H "Origin: chrome-extension://x" http://127.0.0.1:11434/api/tags`. A `403` response means the running server didn't pick up `OLLAMA_ORIGINS`.
3. In **Settings → AI**:
   1. Turn on **Use AI**.
   2. Click **Test** on each row.
   3. Wait for **Search index** to fill. Ghosts saved before AI was on, or before you changed the embedding model, are embedded in the background, one at a time, whenever no other AI work is waiting. The card shows how many are done, the estimated time left, and why indexing paused (for example, Ollama isn't running). It retries every 5 minutes.

### Bring your own key
1. Pick **OpenRouter**, **Gemini** or **OpenAI** for any purpose. The model box suggests models, and you can type any model id.
2. Paste the key into **API keys**.

Keys are stored only in the extension's own storage and sent only to that provider. Content scripts on the sites you visit never see them.

If the decision model fails (for example, Ollama isn't running), the general model handles the rule check instead. If embeddings fail, search falls back to keywords.

## Install a release
1. Download a zip from [Releases](https://github.com/SweaDev/ghostify/releases):
   - `ghostify-<version>-chrome.zip` for Chrome, Edge or Brave;
   - `ghostify-<version>-firefox.zip` for Firefox;
   - `ghostify-newtab-<version>-chrome.zip` or `ghostify-newtab-<version>-firefox.zip` if you want Ghostify on every new tab.
2. **Chrome**:
   1. Unzip the file.
   2. Open `chrome://extensions` and turn on **Developer mode**.
   3. Click **Load unpacked** and select the unzipped folder.
3. **Firefox**:
   1. Open `about:debugging#/runtime/this-firefox`.
   2. Click **Load Temporary Add-on…** and select the zip file, or its `manifest.json` after unzipping.
   3. Firefox removes temporary add-ons when it restarts.

## Build from source
Requires [Bun](https://bun.sh) 1.3 or later and [Node](https://nodejs.org) 22.22.2+, 24.15+ or 26+: Bun installs and runs the scripts, but Vitest and WXT run on the `node` on your PATH. `bun run check` and `bun run test` check both first (`bun run check:env` alone).

```sh
bun install
bun run build           # Chrome  → .output/chrome-mv3
bun run build:firefox   # Firefox → .output/firefox-mv3

# New-tab flavor (optional)
bun run build:newtab           # → .output/chrome-mv3-newtab
bun run build:newtab:firefox   # → .output/firefox-mv3-newtab
```

Load the build unpacked:
- **Chrome**: on `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3`.
- **Firefox**: on `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and select `.output/firefox-mv3/manifest.json`.

For the new-tab flavor, load `.output/chrome-mv3-newtab` or `.output/firefox-mv3-newtab/manifest.json` the same way.

Then:
1. Open <https://dev.to/>, hover a post, and click the ghost.
2. Click the Ghostify toolbar icon, then **Open Ghostify**. If you use the new-tab flavor, open a new tab instead.
   On any page, the popup's page card keeps that page: click **Bookmark**, **Ghostify** or **Later**, or **Snooze** under **More**.
3. To try another site, open it, click the toolbar icon and choose **Add this site**.
4. Optional: set up AI (see [AI setup](#ai-setup)).

### Development
| Command | What it does |
|---|---|
| `bun run dev` / `bun run dev:firefox` | Opens a browser with the extension and hot reload |
| `bun run zip` / `bun run zip:firefox` | Builds the release zips into `.output/` (Firefox also gets a sources zip) |
| `bun run zip:newtab` / `bun run zip:newtab:firefox` | Builds the zips for the new-tab flavor |
| `bun run test` | Runs the unit tests (Vitest) |
| `bun run lint` / `bun run format` | Runs Biome |
| `bun run typecheck` | Runs the TypeScript checks |
| `bun run check` | Runs lint, typecheck and test together |

### Releases
Pushing a `v*` tag runs `.github/workflows/release.yml`. It tests the extension, builds the Chrome, Firefox and Firefox sources zips for both flavors, and attaches them to a GitHub Release:

```sh
git push origin v1.0.0
```

## Project docs
- **v4 (current)**: the spec is `specs/SPEC-v4.md`, the plan is `specs/PLAN-v4.md`, and the tasks are `specs/TASKS-v4.md`. v4.0.0 covers every task, **T69–T85** (Phases 14–17):
  - actions made of atomic actions (`src/actions/atomic/`, one file each; see its `README.md`), the Bookmarks tab, AI only for Bookmarks and Later, and earlier ghosts moved to Bookmarks (Phase 14, v3.1.0);
  - the long-press tray with labels, and pinned Bookmark only buttons (Phase 15, v3.2.0);
  - Inbox, Later in your own order, and bulk actions (Phase 16, v3.3.0);
  - Settings → Actions (Phase 17, v4.0.0).
- **v3 (done)**: the spec is `specs/SPEC-v3.md`, the plan is `specs/PLAN-v3.md`, and the tasks are `specs/TASKS-v3.md`. v3.0.0 covers every task, **T59–T68** (Phases 11–13):
  - a friendly ghost mark as the extension icon and app logo, and the ghost glyph on the button (Phase 11, v2.1.0);
  - the ghost button's look, for all sites or per site, with presets and previews (Phase 12, v2.2.0);
  - hover and click animations (off by default) and the item mist switch (Phase 13, v3.0.0).
- **v2 (done)**: the spec is `specs/SPEC-v2.md`, the plan is `specs/PLAN-v2.md`, and the tasks are `specs/TASKS-v2.md`. v2.0.0 covers every task, **T42–T58** (Phases 7–10), on [feedgrab](https://github.com/SweaDev/feedgrab) 0.6–0.8 (its `spec/SPEC-02.md`):
  - content kinds (post, image, video, audio, PDF) with playable attributes, a kind badge, length and filter (Phase 7, v1.10.0);
  - viewers by kind and local thumbnails (Phase 8, v1.11.0);
  - the Grab panel, docked or in its own window, and content editing in Settings (Phase 9, v1.12.0);
  - item pages read through feedgrab: the Reader's article, and a missing player, author, date or image filled in from the page (Phase 10, v2.0.0).
- **v1 (done)**: `specs/SPEC-v1.md`, `specs/PLAN-v1.md`, `specs/TASKS-v1.md`. It covers every task, **T01–T41** (Phases 1–6), and all of its spec:
  - feedgrab feed reading;
  - the dev.to home feeds (logged in and out), plus adding more sites;
  - custom feed selectors through feedgrab;
  - separate logged-in and logged-out views with their own selectors;
  - the ghost icon on recognized items;
  - removing ghostified items from the feed and keeping them in the extension;
  - viewing later, snoozing, and the Ghostified tab until you remove an item;
  - keyword filtering;
  - the UI;
  - the new-tab option (as a build flavor);
  - local Ollama models (embeddinggemma-2, Gemma 4 E2B, d3:2b) and bring-your-own-key OpenRouter, Gemini and OpenAI, configurable per purpose.
- Phase 5 (T24–T31) came out of a security, performance and UI audit, and added in-browser models:
  - security: the background accepts only the feed messages from web pages, and only about that page's site. Saved posts keep only http(s) links, and their text is capped. Imported sites are validated. Full-content loads are limited to 5 MB of HTML within 20 s. Model lists time out. The extension's content security policy allows no remote code;
  - performance: indexed, limited item lists; search reads only the current model's vectors; a single backlog per indexing run; fewer content-script restarts; a throttled login-view watcher; and a ghost button placed once per frame;
  - UI: Undo for unghostifying, paged lists, a viewer that stays open when its post moves tabs, settings that stay in sync across pages, focus handling for drawers, and a confirmation before deleting a site;
  - in-browser models, which are now the default AI provider (see [AI setup](#ai-setup)).
- Phase 6 (T32–T41) adds backups and snapshots, a better picker (draggable panels, ghostified posts shown while picking), and query parameters ignored across a whole site with a safe update of saved posts. v1.8.0 has T32–T35, and v1.9.0 completes the phase (T36–T41, with feedgrab 0.5.0).

## Known limits
- Ghostify isn't published to the Chrome Web Store or Firefox Add-ons. Install it from a release zip or a local build.
- Decision models get one yes/no (`noul`) System One question per rule. Ghostify reads the documented `{ "noul": <probability> }` answer and a few lenient variants (see `src/ai/decision.ts`). It treats anything else as "no match" and logs it.
- **Load full content** shows what the page sends to Ghostify, using your cookies for that site. Pages built entirely in the browser by scripts may have little readable text. In that case, open the original.
- Pausing a job that is already running stops its request, and **Resume** starts it again from the beginning. Rule checks and searches can't be paused, because a page is waiting for them, so pausing them stops them.
- Data isn't synced between browsers. To move your sites, use export and import in **Settings → Sites**; to move everything, download a snapshot in **Settings → General** and restore it from the file.
- In-browser models are small: summaries are plainer than those from larger models, and the smallest chat models sometimes leave out tags. They run on one CPU thread, because extension pages aren't cross-origin isolated. The extension includes ONNX Runtime's WebAssembly (about 27 MB).

## Permissions
| Permission | Why |
|---|---|
| `storage` | Settings and sites |
| `alarms` | Waking snoozed posts |
| `scripting` | Running Ghostify on sites you add |
| `activeTab` | Reading the current tab in the popup (its address, and the page you keep from the page card), and opening the site picker |
| `offscreen` (Chrome only) | Running the in-browser AI models in a worker (Chrome's background can't start workers) |
| dev.to | The built-in site |
| Other sites (optional) | Requested for one site at a time, when you add it or load a post's full content |

## License
MIT

The ghost icon is original to Ghostify (`src/ui/ghost-art.ts`, MIT); `bun run icon` renders `assets/icon.png` from it.
