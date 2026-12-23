import { DEFAULT_VEIL_STYLE, type VeilLook, type VeilStyle } from '../store/veil-style';

const { mode: _, ...MIST } = DEFAULT_VEIL_STYLE;

/** Ready-made veil looks; a preset sets every field but the mode. */
export const VEIL_PRESETS: { key: string; label: string; look: VeilLook }[] = [
  { key: 'mist', label: 'Violet mist', look: MIST },
  {
    key: 'frosted',
    label: 'Frosted glass',
    look: {
      color: '#ffffff',
      opacity: 35,
      blur: 10,
      saturation: 80,
      border: '#ffffffb3',
      borderWidth: 1,
      borderStyle: 'solid',
      radius: 10,
      shadow: 'soft',
      shadowColor: '#0f172a',
    },
  },
  {
    key: 'dim',
    label: 'Dim',
    look: {
      color: '#000000',
      opacity: 45,
      blur: 3,
      saturation: 30,
      border: '#00000000',
      borderWidth: 0,
      borderStyle: 'none',
      radius: 6,
      shadow: 'none',
      shadowColor: '#000000',
    },
  },
  {
    key: 'outline',
    label: 'Outline only',
    look: {
      color: '#7c5cff',
      opacity: 0,
      blur: 0,
      saturation: 100,
      border: '#7c5cff',
      borderWidth: 2,
      borderStyle: 'dashed',
      radius: 6,
      shadow: 'soft',
      shadowColor: '#7c5cff',
    },
  },
];

export const hasVeilLook = (s: VeilStyle, l: VeilLook) =>
  (Object.keys(l) as (keyof VeilLook)[]).every((k) => s[k] === l[k]);
