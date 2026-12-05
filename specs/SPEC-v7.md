# Ghostify v7: backups and factory reset

v6 (`specs/SPEC-v6.md`) gives every action and tab its own glyph. v7 makes **Settings → General** the place to save, restore and start over: settings get their own backup, every backup restores cleanly, and a factory reset puts Ghostify back to how it was installed.

## Features

- **Three backups.** A *data backup* holds your Ghostified items. A *settings backup* holds your sites, settings and preferences (the Grab panel's dock, Show hidden, AI paused). A *snapshot* holds both, plus AI summaries, read pages and samples. None of them holds API keys or thumbnails.
- **Restore any of them.** Restore from file takes any of the three files, and each snapshot in the list restores in one click. A data backup adds its items (a newer copy wins); a settings backup replaces sites, settings and preferences and leaves items and API keys alone; a snapshot replaces everything but API keys. Built-in sites come back with this version's feeds and pages. Items in tabs that the restored settings don't have move to Ghostified.
- **Undo.** Ghostify takes a snapshot before every restore and every factory reset, so either can be undone from the list.
- **Factory reset.** Two options in Settings → General:
  - **Settings only**: sites, settings, preferences and API keys go back to how they were installed; Ghostified items and AI data stay. Items in tabs of your own move to Ghostified.
  - **Settings + data**: the same, and every Ghostified item, AI summary, read page, sample and thumbnail is deleted.
  Both keep the snapshot list and the AI models downloaded for the browser.

## Ownership
All of v7 is Ghostify's product UI and storage; feedgrab is unchanged.
