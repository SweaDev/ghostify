import type { ImgHTMLAttributes } from 'react';
import { MARK_SVG, STICKER_SVG, svgUrl } from '../look/ghost-art';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'>;

const STICKER = svgUrl(STICKER_SVG);
const MARK = svgUrl(MARK_SVG);

/** A small decorative ghost (size it with `size-*`); readable on light and dark backgrounds. */
export function GhostIcon(props: Props) {
  return <img src={STICKER} alt="" aria-hidden="true" draggable={false} {...props} />;
}

/** The Ghostify logo: the same mark as the extension icon. */
export function GhostMark(props: Props) {
  return <img src={MARK} alt="" aria-hidden="true" draggable={false} {...props} />;
}
