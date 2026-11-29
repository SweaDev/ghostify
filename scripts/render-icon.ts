/** Renders the Ghostify mark to `assets/icon.png`, the base that `@wxt-dev/auto-icons` resizes. */
import sharp from 'sharp';
import { MARK_SVG } from '../src/ui/ghost-art';

const out = new URL('../assets/icon.png', import.meta.url).pathname;
await sharp(Buffer.from(MARK_SVG)).png({ compressionLevel: 9 }).toFile(out);
console.log(`wrote ${out}`);
