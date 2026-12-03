import { safeUrl } from '../../background/guard';
import { defineAtomic } from '../define';

/** `[title](url)`, with the brackets of the title escaped. */
const markdown = (title: string, url: string) =>
  `[${title.replace(/[[\]\\]/g, '\\$&')}](${url.replace(/[()]/g, (c) => (c === '(' ? '%28' : '%29'))})`;

/** Copies the item's link to the clipboard. */
export default defineAtomic({
  id: 'copy-link',
  label: 'Copy link',
  description:
    'Copies the item’s original link, as a plain URL, a Markdown link, or its title and URL.',
  params: {
    format: {
      type: 'select',
      label: 'As',
      default: 'url',
      options: [
        { value: 'url', label: 'URL' },
        { value: 'markdown', label: 'Markdown link' },
        { value: 'title', label: 'Title and URL' },
      ],
    },
  },
  run: async (ctx, { format }) => {
    const url = safeUrl(ctx.item.url);
    if (!url) return;
    const title = ctx.item.title.trim();
    const text =
      !title || format === 'url'
        ? url
        : format === 'markdown'
          ? markdown(title, url)
          : `${title}\n${url}`;
    await ctx.services.copy(text);
  },
});
