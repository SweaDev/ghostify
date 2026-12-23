<div align="center">

<img src="assets/icon.png" alt="" width="96">

# Ghostify (beta)

**Ghost the posts you've seen. Keep the ones you want for later.**

A browser extension for feeds that keep showing you the same posts. Hover a post and click the
ghost: it disappears from the site, and Ghostify keeps it for you to queue, read later, snooze,
search, and summarize with AI that can run entirely in your browser.

[![Release](https://img.shields.io/github/v/release/SweaDev/ghostify?sort=semver&color=7c3aed)](https://github.com/SweaDev/ghostify/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-16a34a)](LICENSE)
![Chrome and Firefox](https://img.shields.io/badge/browsers-Chrome%20%C2%B7%20Firefox-2563eb)
![Local first](https://img.shields.io/badge/data-local%20only-0d9488)
[![Built on feedgrab](https://img.shields.io/badge/built%20on-feedgrab-d97706)](https://github.com/SweaDev/feedgrab)

<img src="docs/images/feed.png" alt="A feed with the ghost button over a post and its tray of actions open: Snooze, Later, Ghostify, Bookmark and Queue" width="860">

</div>

## Why Ghostify

Feeds are built to keep you scrolling, and they love to show you what you already saw. Ghostify
puts you in charge of your feed without an account, a server or a new app to check:

- 👻 **One click hides a post.** It stays hidden on reload and when infinite scroll brings it back.
- 📥 **Nothing is lost.** Every hidden post is kept in Ghostify: queue it, bookmark it, read it
  later or snooze it until the weekend.
- 🌐 **Any site with a feed.** The built-in site works out of the box; add others in three steps,
  and [feedgrab](https://github.com/SweaDev/feedgrab) finds their feeds for you.
- 🔒 **Yours alone.** Everything stays in your browser. AI is optional, and can run in the browser
  too.

## Highlights

<table>
<tr>
<td width="50%" valign="top">

**Queue it for today.** Long-press the ghost for a tray of actions. **Queue** collects posts by
the day you queued them, Today on top, in the popup and on the Ghostify page.

<img src="docs/images/popup.png" alt="The Ghostify popup on its Queued tab, with posts grouped under Today and Yesterday" width="380">

</td>
<td width="50%" valign="top">

**Your lists, your way.** Queued, Bookmarked, Ghostified, Later, Snoozed and Viewed, plus tabs of
your own. Search by keyword or meaning, filter by site or kind, act on many at once.

<img src="docs/images/queued.png" alt="The Ghostify page on Queued, with search, sort and filters above posts grouped by day" width="420">

</td>
</tr>
<tr>
<td valign="top">

**Read without the noise.** The viewer shows each post the way it's best seen (a player, a large
image, a PDF or the text), loads the full article without ads, and can summarize it or answer your
questions.

<img src="docs/images/detail-dark.png" alt="A post in the viewer in the dark theme, with its AI summary and tags" width="420">

</td>
<td valign="top">

**Make it yours.** Actions are made of small steps you can edit. Restyle the ghost button, its
labels and the veil over hidden posts, with presets, for all sites, one site or
one of its feeds.

<img src="docs/images/appearance.png" alt="Settings, Appearance: the theme, the ghost button's position and its look presets" width="420">

</td>
</tr>
</table>

More in the [feature tour](docs/FEATURES.md): keeping any page from the popup, the Grab panel for
new sites, auto-ghostify rules, backups and snapshots, and the new-tab flavor.

## Install

Ghostify isn't in the browser stores yet. Download the latest zip from
[**Releases**](https://github.com/SweaDev/ghostify/releases/latest):

| Browser | File | How to load it |
|---|---|---|
| Chrome, Edge, Brave | `ghostify-<version>-chrome.zip` | Unzip it, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the folder. |
| Firefox | `ghostify-<version>-firefox.zip` | Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick the zip. Firefox removes it when it restarts. |

Want Ghostify on every new tab? Use the `ghostify-newtab-*` zip instead (one flavor, not both).
To build it yourself, see [Developing Ghostify](docs/DEVELOPMENT.md).

## Quick start

1. Open <https://dev.to/>, the built-in site, hover a post and click the ghost. It's gone, and an
   **Undo** toast lets you take it back.
2. **Long-press** the ghost (or right-click it) for the tray: **Queue**, **Bookmark**,
   **Ghostify**, **Later** and **Snooze**.
3. Click the Ghostify toolbar icon to see your lists, then **Open Ghostify** for the full page.
4. On another site with a feed, click the toolbar icon and choose **Add this site**. On any page,
   the popup's page card keeps the page itself.
5. Optional: turn on AI in **Settings → AI** (see below).

## Private by design

- Your posts, lists and settings live in your browser's own storage. No account, no sync, no
  tracking.
- Ghostify asks for access to one site at a time, only when you add it, load a post from it or allow its thumbnails.
- **AI is off until you turn it on**, and then it's your choice where it runs:
  - **in your browser**: small open models, no GPU or key needed, downloaded only when you ask;
  - **on your machine** with [Ollama](https://ollama.com);
  - **with your own key** for OpenRouter, Gemini or OpenAI, sent only to that provider.

  It writes summaries and tags, powers semantic search and **Ask AI**, and runs auto-ghostify
  rules such as "posts that are mostly self-promotion". Set it up with the [guide](docs/GUIDE.md).

## Updates
Latest: [**v10.0.0**](https://github.com/SweaDev/ghostify/tree/v10.0.0) ([release](https://github.com/SweaDev/ghostify/releases/tag/v10.0.0))

- **Upgrades** you run when you want to, in **Settings → General**; the first gives posts longer ids, so a new post is never taken for a saved one (v10.0).
- Give a feed its own ghost button position, look, labels and tray, apart from the rest of its site (v9.1).
- **Deep Veil** blurs all of a hidden post on every site, **Media Veil** only its pictures and videos; choose per site or per feed, and every feed has a name (v9.0).
- Ghostify 8: built on feedgrab 0.14, and AI requests from pages are checked before they reach a model (v8.0).
- **Queue** a post and find it in **Queued**, grouped by the day you queued it with Today on top (v7.3).
- The popup's eye button shows hidden posts **Hidden**, **Blurred** under a veil, or in full (v7.2).
- Back up, restore or reset just your **preferences**, apart from sites and other settings (v7.1).
- **Factory reset** for your settings, or your settings and data, undone by a snapshot (v7.0).
- Every action and tab has its own **glyph**: a drawn one, or any emoji or symbol by name (v6.0).
- Make **tabs of your own** and fill them with your actions (v5.5).
- Keep **the page you're on** from the popup, on any site, with an optional offline copy (v5.0).
- Make the ghost button yours in **Settings → Actions**: edit, create and order actions and their steps (v4.0).
- Every ghost knows whether it's a post, image, video, audio or PDF, and the viewer shows it that way (v2.0).
- The **Grab panel** adds any site in three steps, docked in the page or in its own window (v1.12).
- AI runs in your browser by default, with no GPU, Ollama or API key needed (v1.2).

See [CHANGELOG.md](CHANGELOG.md) for every release.

## Built on feedgrab

Ghostify finds and understands feeds with [feedgrab](https://github.com/SweaDev/feedgrab), a
library for any project that grabs feeds: detection, selectors, item ids, content kinds and typed
attributes. Ghostify adds the product around it: sites, lists, actions, storage and the UI.

## Docs

- [Feature tour](docs/FEATURES.md): everything Ghostify does, area by area.
- [Guide](docs/GUIDE.md): AI setup (in the browser, Ollama, your own key) and known limits.
- [Developing Ghostify](docs/DEVELOPMENT.md): building, commands, releases, specs and permissions.
- [Changelog](CHANGELOG.md): every release.

## License

[MIT](LICENSE). The ghost icon is original to Ghostify (`src/look/ghost-art.ts`, MIT); `bun run icon`
renders `assets/icon.png` from it.
