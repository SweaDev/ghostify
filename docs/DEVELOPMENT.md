# Developing Ghostify

How to build, test and release Ghostify, where its plans live, and what it asks the browser for. Contributors and coding agents also read [`AGENTS.md`](../AGENTS.md).

## Build from source
Requires [Bun](https://bun.sh) 1.3 or later and [Node](https://nodejs.org) 22.22.2+, 24.15+ or 26+: Bun installs and runs the scripts, but Vitest and WXT run on the `node` on your PATH. `bun run check` and `bun run test` check both first (`bun run check:env` alone).

`scripts/setup-env.sh` sets up a machine for Ghostify and [feedgrab](https://github.com/SweaDev/feedgrab) side by side (tools, Bun, `bun install`, git identity and an SSH signing key). It is idempotent.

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

For the new-tab flavor, load `.output/chrome-mv3-newtab` or `.output/firefox-mv3-newtab/manifest.json` the same way. Install either flavor, not both.

## Commands
| Command | What it does |
|---|---|
| `bun run dev` / `bun run dev:firefox` | Opens a browser with the extension and hot reload |
| `bun run build` / `bun run build:firefox` | Production build into `.output/` |
| `bun run build:newtab` / `bun run build:newtab:firefox` | The new-tab flavor |
| `bun run zip` / `bun run zip:firefox` | Release zips into `.output/` (Firefox also gets a sources zip) |
| `bun run zip:newtab` / `bun run zip:newtab:firefox` | Release zips of the new-tab flavor |
| `bun run test` | Unit tests (Vitest, happy-dom, fake-indexeddb) |
| `bun run lint` / `bun run format` | Biome |
| `bun run typecheck` | `wxt prepare` and the TypeScript checks |
| `bun run check:env` | Node and Bun against `package.json` `engines` |
| `bun run check` | check:env, lint, typecheck and test together |
| `bun run icon` | Renders `assets/icon*.png` from the ghost mark in `src/look/ghost-art.ts` |
| `bun run gen:glyphs` | Regenerates `src/ui/glyph-names.json`, the names the glyph picker searches |
| `bun run screenshots` | Builds Chrome and takes the README pictures in `docs/images/` from a demo feed (`--no-build` reuses the build; `CHROMIUM_PATH` picks the browser, else Playwright's own Chromium: `bunx playwright install chromium`) |

## Releases
Releases come only from `main`. Each one is a signed, annotated tag whose name is the version in `package.json`:

```sh
git tag -a v9.1.2 -m "What it adds"
git push origin main
git push origin v9.1.2
```

Pushing a `v*` tag runs `.github/workflows/release.yml`. It refuses a tag that is not on `main` or that doesn't match `package.json`, then checks the extension and builds the Chrome, Firefox and Firefox sources zips for both flavors. A last job, the only one that can write to the repository, attaches them to a GitHub Release. No workflow runs on ordinary pushes. Publishing to browser stores is out of scope.

## Project docs
Each version of Ghostify is a spec, a plan and a task list in `specs/`. A finished set is frozen; [`CHANGELOG.md`](../CHANGELOG.md) lists every release.

| Version | Spec, plan, tasks | Tasks | Phases | Status |
|---|---|---|---|---|
| v10 | [`SPEC-v10`](../specs/SPEC-v10.md), [`PLAN-v10`](../specs/PLAN-v10.md), [`TASKS-v10`](../specs/TASKS-v10.md) | T225–T255 | 46–49 | done: each feed its own button and tray; audit fixes; tidying; upgrades and longer post ids |
| v9 | [`SPEC-v9`](../specs/SPEC-v9.md), [`PLAN-v9`](../specs/PLAN-v9.md), [`TASKS-v9`](../specs/TASKS-v9.md) | T214–T224 | 44–45 | done: veil modes per site and feed, named feeds, feedgrab 0.15 |
| v8 | [`SPEC-v8`](../specs/SPEC-v8.md), [`PLAN-v8`](../specs/PLAN-v8.md), [`TASKS-v8`](../specs/TASKS-v8.md) | T183–T213 | 40–43 | done: fixes, tidying, these docs, feedgrab 0.14 |
| v7 | [`SPEC-v7`](../specs/SPEC-v7.md), [`PLAN-v7`](../specs/PLAN-v7.md), [`TASKS-v7`](../specs/TASKS-v7.md) | T165–T182 | 35–39 | done |
| v6 | [`SPEC-v6`](../specs/SPEC-v6.md), [`PLAN-v6`](../specs/PLAN-v6.md), [`TASKS-v6`](../specs/TASKS-v6.md) | T146–T164 | 32–34 | done |
| v5 | [`SPEC-v5`](../specs/SPEC-v5.md), [`PLAN-v5`](../specs/PLAN-v5.md), [`TASKS-v5`](../specs/TASKS-v5.md) | T100–T145 | 22–31 | done |
| v4 | [`SPEC-v4`](../specs/SPEC-v4.md), [`PLAN-v4`](../specs/PLAN-v4.md), [`TASKS-v4`](../specs/TASKS-v4.md) | T69–T99 | 14–21 | done |
| v3 | [`SPEC-v3`](../specs/SPEC-v3.md), [`PLAN-v3`](../specs/PLAN-v3.md), [`TASKS-v3`](../specs/TASKS-v3.md) | T59–T68 | 11–13 | done |
| v2 | [`SPEC-v2`](../specs/SPEC-v2.md), [`PLAN-v2`](../specs/PLAN-v2.md), [`TASKS-v2`](../specs/TASKS-v2.md) | T42–T58 | 7–10 | done |
| v1 | [`SPEC-v1`](../specs/SPEC-v1.md), [`PLAN-v1`](../specs/PLAN-v1.md), [`TASKS-v1`](../specs/TASKS-v1.md) | T01–T41 | 1–6 | done |

Where each part of the code lives, and what may import what, is in the source map in [`AGENTS.md`](../AGENTS.md).

Atomic actions, the steps that actions are made of, are one file each in `src/actions/atomic/` (see its [`README.md`](../src/actions/atomic/README.md)).

## Permissions
| Permission | Why |
|---|---|
| `storage` | Settings and sites |
| `unlimitedStorage` | Keeping your posts when the disk is nearly full (Chrome may otherwise clear them) |
| `alarms` | Waking snoozed posts |
| `scripting` | Running Ghostify on sites you add |
| `activeTab` | Reading the current tab in the popup (its address, and the page you keep from the page card), and opening the site picker |
| `clipboardWrite` | The **Copy link** step, which writes the clipboard from the background |
| `offscreen` (Chrome only) | Running the in-browser AI models in a worker (Chrome's background can't start workers) |
| dev.to | The built-in site |
| Other sites (optional) | Requested for one site at a time, when you add it, load a post's full content or allow thumbnails |
