# Ghostify v4: actions

v3 (`specs/SPEC-v3.md`) gives the ghost button its look. v4 gives it more to do: one press ghostifies, a long press offers more actions, and each action is a recipe of small steps you can change.

## Features

- **Action tray.** Clicking the ghost button still ghostifies the item. A long press (or a right-click, or an arrow key while it has focus) opens a tray of more ghost buttons beside it, each with a label above it: to the left when the button sits at a right corner, else to the right. The tray buttons look like the ghost button; the label text is per action and the label style (color, background, size, weight, corner radius, or no label) is set in Settings. Four by default; actions can be added to or removed from the tray for all sites or per site.
- **Top-level actions.** Each button runs one top-level action, made of one or more atomic actions run in order, each either awaited or started in the background. Built in:
  - **Ghostify** (the ghost button): hides the item and puts it in **Ghostified**. Ghostified items get no AI work (no summary, tags or semantic index); they wait there to be dealt with one by one or in bulk.
  - **Bookmark + Hide**: hides the item and puts it in **Bookmarks**, with AI work (when AI is on).
  - **Bookmark Only**: puts the item in **Bookmarks** with AI work, and leaves it on the site with its tray button pinned on it. Clicking the pinned button again (or removing it in Bookmarks) removes the bookmark.
  - **Later**: hides the item and adds it to the end of **Later**, with AI work.
  - **Snooze**: hides the item and puts it in **Snoozed**; after 3 days (set per action) it is unghostified: it leaves Ghostify and shows on the site again.

  In Settings → Actions every action can be edited (label and steps), turned off, reset, duplicated or deleted (built-ins reset instead), and new ones created.
- **Atomic actions.** Small steps such as hiding an item, adding it to a tab, snoozing it, summarizing it or adding it to the semantic index. Each is one file with one function in `src/actions/atomic/`; a new file there shows up in Settings with its options, ready to be added to any top-level action. Every atomic action has unit tests.
- **Inbox.** The first 5 items of Later (set in Settings) show in **Inbox**. Acting on one (Bookmark, Ghostify, Snooze, Later again, or Unghostify so it shows on the site again) brings in the next. Later can be put in any order by dragging or with Move to top / bottom.
- **Bulk actions.** Select items on any tab and run any action, or Unghostify, on all of them, with Undo.
- **Upgrade.** Items hidden by hand before v4 behaved like Bookmark + Hide, so they move to Bookmarks and keep their AI data. Items hidden by an auto rule stay in Ghostified. Items snoozed before v4 come back as hidden bookmarks when their time is up.

## Ownership
All of this is Ghostify product (see `AGENTS.md`): hiding still goes through feedgrab `removeItem`; feedgrab is unchanged.
