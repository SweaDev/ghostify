import { type ButtonStyle, DEFAULT_BUTTON_STYLE } from '../store/button-style';

/** The look fields a preset sets; glyph, size, opacity and motion stay as the user chose. */
export type Look = Omit<ButtonStyle, 'glyph' | 'size' | 'opacity' | 'hover' | 'click' | 'aura'>;

const look = ({
  glyph: _g,
  size: _s,
  opacity: _o,
  hover: _h,
  click: _c,
  aura: _a,
  ...rest
}: ButtonStyle): Look => rest;

/** One-click looks for the ghost button, each tuned to stand out somewhere different. */
export const PRESETS: { key: string; label: string; look: Look }[] = [
  { key: 'classic', label: 'Classic', look: look(DEFAULT_BUTTON_STYLE) },
  {
    key: 'contrast',
    label: 'High contrast',
    look: {
      radius: 50,
      fill: '#000000',
      fill2: '#000000',
      gradient: false,
      angle: 135,
      border: '#ffffff',
      borderWidth: 2,
      icon: '#ffffff',
      face: '#000000',
      outer: { color: '#00000080', blur: 10, y: 3 },
      inner: { color: '#00000000', blur: 0, y: 0 },
      glow: '#facc15',
    },
  },
  {
    key: 'glass',
    label: 'Light glass',
    look: {
      radius: 50,
      fill: '#ffffffe6',
      fill2: '#ede9fecc',
      gradient: true,
      angle: 160,
      border: '#7c5cff66',
      borderWidth: 1,
      icon: '#7c5cff',
      face: '#ffffff',
      outer: { color: '#1e1b4b40', blur: 14, y: 4 },
      inner: { color: '#ffffffcc', blur: 3, y: 1 },
      glow: '#a78bfa',
    },
  },
  {
    key: 'midnight',
    label: 'Midnight',
    look: {
      radius: 30,
      fill: '#1e1b4b',
      fill2: '#0f172a',
      gradient: true,
      angle: 160,
      border: '#a78bfa59',
      borderWidth: 1,
      icon: '#ede9fe',
      face: '#1e1b4b',
      outer: { color: '#00000080', blur: 16, y: 6 },
      inner: { color: '#a78bfa33', blur: 6, y: 2 },
      glow: '#a78bfa',
    },
  },
  {
    key: 'neon',
    label: 'Neon',
    look: {
      radius: 50,
      fill: '#ff2bd6',
      fill2: '#00e5ff',
      gradient: true,
      angle: 135,
      border: '#ffffffb3',
      borderWidth: 2,
      icon: '#ffffff',
      face: '#3b0764',
      outer: { color: '#ff2bd680', blur: 22, y: 0 },
      inner: { color: '#ffffff4d', blur: 6, y: 2 },
      glow: '#00e5ff',
    },
  },
];

/** Whether a style currently has a preset's look. */
export const hasLook = (s: ButtonStyle, l: Look) =>
  JSON.stringify(look(s)) === JSON.stringify({ ...look(s), ...l });
