/**
 * Renders the Ghostify mark: `assets/icon.png`, the base that `@wxt-dev/auto-icons` resizes to
 * every size, and `assets/icon-16.png` / `assets/icon-32.png` from the small mark, which replace
 * the toolbar sizes in the build (see `wxt.config.ts`).
 */
import sharp from 'sharp';
import { MARK_SVG, smallMarkSvg } from '../src/look/ghost-art';

const at = (path: string) => new URL(`../${path}`, import.meta.url).pathname;
await sharp(Buffer.from(MARK_SVG)).png({ compressionLevel: 9 }).toFile(at('assets/icon.png'));
for (const size of [16, 32]) {
  await sharp(Buffer.from(smallMarkSvg(size >= 32)))
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(at(`assets/icon-${size}.png`));
}
console.log('wrote assets/icon.png, icon-16.png and icon-32.png');
