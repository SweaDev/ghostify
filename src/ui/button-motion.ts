import type { ClickMotion, HoverMotion } from '../store/button-style';

/**
 * A ghost button animation. `css` targets `.gb` with the motion's class (`hv-<key>` while the
 * button is shown, `ck-<key>` once it is clicked, with `.out`); `ms` is how long it runs.
 */
export interface Motion {
  label: string;
  ms: number;
  css: string;
}

/**
 * Hover animations, played while the button is shown. To add one, add its key to
 * `HOVER_MOTIONS` (`src/store/button-style.ts`) and its entry here.
 */
export const HOVER: Record<Exclude<HoverMotion, 'none'>, Motion> = {
  pulse: {
    label: 'Pulse glow',
    ms: 1800,
    css: `
.gb.on.hv-pulse { animation: gb-pulse 1.8s ease-in-out infinite; }
@keyframes gb-pulse {
  50% {
    box-shadow: 0 0 0 5px color-mix(in srgb, var(--gb-glow) 25%, transparent),
      0 0 22px color-mix(in srgb, var(--gb-glow) 70%, transparent), var(--gb-shadow);
  }
}`,
  },
  spin: {
    label: 'Spin-in',
    ms: 650,
    css: `
.gb.on.hv-spin { animation: gb-spin .65s cubic-bezier(.2, .8, .3, 1.2) backwards; }
@keyframes gb-spin { from { opacity: 0; transform: translateY(12px) scale(.4) rotate(-200deg); } }`,
  },
};

/** Click animations, played when an item is ghostified (same steps as `HOVER` to add one). */
export const CLICK: Record<Exclude<ClickMotion, 'none'>, Motion> = {
  poof: {
    label: 'Poof',
    ms: 450,
    css: `
.gb.out.ck-poof { animation: gb-poof .45s ease-in forwards; }
@keyframes gb-poof { to { opacity: 0; transform: translateY(-28px) scale(1.3) rotate(8deg); filter: blur(3px); } }`,
  },
  squash: {
    label: 'Squash',
    ms: 420,
    css: `
.gb.out.ck-squash { animation: gb-squash .42s ease-in forwards; }
@keyframes gb-squash {
  30% { transform: scale(1.25, .7); }
  60% { opacity: 1; transform: translateY(-6px) scale(.85, 1.2); }
  to { opacity: 0; transform: translateY(-10px) scale(.2); }
}`,
  },
};

/** How long a click animation runs (0 for none). */
export const clickMs = (k: ClickMotion) => (k === 'none' ? 0 : CLICK[k].ms);

/** Every animation's CSS; a clicked button without one just disappears. */
export const MOTION_CSS = `
.gb.out { pointer-events: none; }
.gb.out.ck-none { visibility: hidden; }
${[...Object.values(HOVER), ...Object.values(CLICK)].map((m) => m.css).join('\n')}
@media (prefers-reduced-motion: reduce) { .gb { animation: none !important; } }
`;
