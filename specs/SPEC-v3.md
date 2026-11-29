# Ghostify v3: a ghost of your own

v2 (`specs/SPEC-v2.md`) understands what each ghostified item is. v3 gives Ghostify a recognizable face and lets the ghost button fit any site, theme or thumbnail.

## Features

- **Main icon.** One original ghost mark (a glowing ghost on a violet-to-blue tile) is the extension icon at every size and the logo in the popup, the Ghostify page, Settings and the Grab panel. It looks the same on every OS (no emoji font) and is fixed: Settings can't change it.
- **Ghost glyph.** The ghost button and Ghostify's small decorative ghosts use the same silhouette as the mark.
- **Ghost button style.** Settings → Appearance styles the ghost button for all sites, and any site can have its own style (like the button's position). The button's structure stays the same; its look is customizable:
  - glyph (the ghost, or the 👻 emoji), size, resting opacity and corner radius;
  - background: a solid color or a two-color gradient with an angle;
  - border color and width;
  - ghost color and face (eyes and mouth) color;
  - outer shadow and inner shadow (color with opacity, blur, vertical offset);
  - hover glow color.

  Presets (Classic, High contrast, Light glass, Midnight, Neon) set the look in one click and can then be tweaked. A live preview shows the button over a light page, a dark page and a photo thumbnail, so it can be checked where it has to stand out. Reset returns to Classic.
- **Motion.** Animations are off by default. A hover animation (Pulse glow, Spin-in) plays while the button is shown; a click animation (Poof, Squash) plays when an item is ghostified. Both lists are a registry, so more can be added later without touching the settings model. The item mist (the item's highlight while the button is hovered, and its fade when ghostified) is on by default and can be turned off. All motion is per style (global or per site) and honours reduced motion.

## Ownership
All of this is Ghostify product UI (see `AGENTS.md`); feedgrab is unchanged.
