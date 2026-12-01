import type { LabelStyle } from '../store/label-style';

/** The part of a label style a preset sets; size, weight, radius and show stay yours. */
type LabelLook = Pick<
  LabelStyle,
  'color' | 'background' | 'outline' | 'outlineWidth' | 'shadow' | 'blur'
>;

export const LABEL_PRESETS: { key: string; label: string; look: LabelLook }[] = [
  {
    key: 'midnight',
    label: 'Midnight ring',
    look: {
      color: '#ffffff',
      background: '#1e1b4bf0',
      outline: '#ffffffd9',
      outlineWidth: 1.5,
      shadow: 'soft',
      blur: false,
    },
  },
  {
    key: 'glass',
    label: 'Light glass',
    look: {
      color: '#1e1b4b',
      background: '#ffffffd9',
      outline: '#1e1b4b40',
      outlineWidth: 1,
      shadow: 'soft',
      blur: true,
    },
  },
  {
    key: 'violet',
    label: 'Ghost violet',
    look: {
      color: '#ffffff',
      background: '#7c5cff',
      outline: '#ffffff',
      outlineWidth: 1.5,
      shadow: 'soft',
      blur: false,
    },
  },
  {
    key: 'contrast',
    label: 'High contrast',
    look: {
      color: '#ffffff',
      background: '#000000',
      outline: '#ffffff',
      outlineWidth: 2,
      shadow: 'strong',
      blur: false,
    },
  },
];

export const hasLabelLook = (s: LabelStyle, l: LabelLook) =>
  (Object.keys(l) as (keyof LabelLook)[]).every((k) => s[k] === l[k]);
