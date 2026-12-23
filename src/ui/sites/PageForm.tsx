import {
  checkDescriptor,
  type FeedContent,
  type FeedDescriptor,
  type ItemStructure,
  type PermalinkCandidate,
  type PermalinkParam,
  type Selector,
} from 'feedgrab';
import { useState } from 'react';
import { editPage, type PageDraft, pageDraft } from '../../sites/edit';
import { syncFeedSettings } from '../../sites/feed-settings';
import { linkOptions, linkParams, withIgnore, withPostLink } from '../../sites/links';
import type { Site, SiteProfileEntry, View } from '../../sites/model';
import { saveSite } from '../../sites/registry';
import { defaultReference, withStructure } from '../../sites/structure';
import { renameSamples } from '../../store/samples';
import { btn, btnPrimary, field } from '../kit';
import { VIEW_LABEL } from './bits';
import { ContentField } from './ContentField';
import { LinkField, ParamsField, SelectorField, StructureField } from './feed-fields';
import { type Sample, SampleStatus, useSamples } from './SampleCheck';

/**
 * The sample's posts under `d`, feedgrab's post-link suggestions for its sample post (the one
 * most like `d`'s structure) and the post links' query parameters.
 */
function sampleLinks(
  sample: Sample | undefined,
  d: FeedDescriptor,
): { posts: Element[]; options: PermalinkCandidate[]; found: PermalinkParam[] } {
  if (!sample) return { posts: [], options: [], found: [] };
  const { items } = checkDescriptor(sample.doc, d, { baseUrl: sample.row.url });
  const posts = items.map((i) => i.element);
  return {
    posts,
    options: linkOptions(posts, defaultReference(posts, d.structure), sample.row.url),
    found: linkParams(items, d, sample.row.url),
  };
}

/** Edits a page: its path, view and feeds, checked against the feeds' saved samples. */
export function PageForm(props: {
  site: Site;
  index: number;
  entry: SiteProfileEntry;
  onDone(): void;
}) {
  const { site, index, entry, onDone } = props;
  const [draft, setDraft] = useState<PageDraft>(() => pageDraft(entry));
  const [ignore, setIgnore] = useState<string[]>(() => site.ignoreParams ?? []);
  const [error, setError] = useState<string>();
  const many = entry.profile.feeds.length > 1;
  const samples = useSamples(site.id);
  type DraftFeed = PageDraft['feeds'][number];
  const updateFeed = (i: number, fn: (f: DraftFeed) => DraftFeed) =>
    setDraft((d) => ({ ...d, feeds: d.feeds.map((f, j) => (j === i ? fn(f) : f)) }));
  const setName = (i: number, name: string) => updateFeed(i, (f) => ({ ...f, name }));
  // A new post link has its own query parameters, so changing it keeps all of them again.
  const setFeed = (i: number, part: 'container' | 'item' | 'link', sel: Selector) =>
    updateFeed(i, ({ params, ...f }) => ({
      ...f,
      [part]: sel,
      ...(part !== 'link' && params && { params }),
    }));
  const setParams = (i: number, next?: string[]) =>
    updateFeed(i, ({ params: _, ...f }) => ({ ...f, ...(next && { params: next }) }));
  const setStructure = (i: number, next?: ItemStructure) =>
    updateFeed(i, ({ structure: _, ...f }) => ({ ...f, ...(next && { structure: next }) }));
  const setContent = (i: number, next?: FeedContent) =>
    updateFeed(i, ({ content: _, ...f }) => ({ ...f, ...(next && { content: next }) }));
  const save = async () => {
    try {
      const { site: edited, renamed, names } = editPage(site, index, draft);
      const { ignoreParams: _, ...next } = edited;
      await saveSite(ignore.length ? { ...next, ignoreParams: ignore } : next);
      await renameSamples(site.id, renamed);
      await syncFeedSettings({ siteId: site.id, names });
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <form
      aria-label={`Edit ${entry.profile.pathPattern}`}
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      onKeyDown={(e) => e.key === 'Escape' && onDone()}
    >
      <div className="flex flex-wrap gap-2">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-zinc-500">
          Path pattern
          <input
            value={draft.pathPattern}
            placeholder="/ or /top/*"
            spellCheck={false}
            onChange={(e) => setDraft({ ...draft, pathPattern: e.target.value })}
            className={`${field} font-mono text-xs text-zinc-900 dark:text-zinc-100`}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          View
          <select
            value={draft.view}
            onChange={(e) => setDraft({ ...draft, view: e.target.value as View })}
            className={`${field} text-zinc-900 dark:text-zinc-100`}
          >
            {(Object.keys(VIEW_LABEL) as View[]).map((v) => (
              <option key={v} value={v}>
                {VIEW_LABEL[v]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {entry.profile.feeds.map((f, i) => {
        const d = draft.feeds[i];
        if (!d) return null;
        const sample = samples?.get(f.id);
        const edited = withStructure(
          withPostLink(
            { ...f, container: d.container, item: d.item },
            { selector: d.link, ...(d.params && { params: d.params }) },
          ),
          d.structure,
        );
        const { posts, options, found } = sampleLinks(sample, withIgnore(edited, ignore));
        const name = (part: string) =>
          many
            ? `${f.name} ${part} selector`
            : `${part[0]?.toUpperCase()}${part.slice(1)} selector`;
        return (
          <fieldset
            key={f.id}
            className="flex flex-col gap-1.5 rounded-lg border border-zinc-200 p-2.5 dark:border-zinc-800"
          >
            <legend className="px-1 font-medium text-xs">{f.name}</legend>
            <label className="flex flex-col gap-1 text-xs text-zinc-500">
              Name (empty it to name the feed after its page)
              <input
                value={d.name}
                maxLength={60}
                spellCheck={false}
                onChange={(e) => setName(i, e.target.value)}
                className={`${field} text-sm text-zinc-900 dark:text-zinc-100`}
              />
            </label>
            <span className="text-xs text-zinc-500">Container (the feed's list element)</span>
            <SelectorField
              label={name('container')}
              value={d.container}
              onChange={(s) => setFeed(i, 'container', s)}
            />
            <span className="text-xs text-zinc-500">
              Item (each post, matched inside the container)
            </span>
            <SelectorField
              label={name('item')}
              value={d.item}
              onChange={(s) => setFeed(i, 'item', s)}
            />
            <span className="text-xs text-zinc-500">
              Post link (inside each item; leave empty to pick it automatically)
            </span>
            <LinkField
              label={name('link')}
              value={d.link}
              options={options}
              base={sample?.row.url ?? `https://${site.hostname}/`}
              onChange={(s) => setFeed(i, 'link', s)}
            />
            <ParamsField
              label={name('link')}
              host={site.hostname}
              found={found}
              params={d.params}
              ignore={ignore}
              onChange={(p) => setParams(i, p)}
              onIgnore={setIgnore}
            />
            <span className="text-xs text-zinc-500">
              Post structure (parts inside each item; the button skips items without a required
              part, like ads and headings)
            </span>
            <StructureField
              label={many ? `${f.name} part` : 'Part'}
              structure={d.structure}
              posts={posts}
              onChange={(st) => setStructure(i, st)}
            />
            <span className="text-xs text-zinc-500">
              Content (what the feed holds; attributes are read automatically unless you add a
              selector)
            </span>
            <ContentField
              content={d.content}
              descriptor={withIgnore(edited, ignore)}
              {...(sample && { sample: { doc: sample.doc, url: sample.row.url } })}
              onChange={(c) => setContent(i, c)}
            />
            {samples && (
              <SampleStatus
                sample={sample}
                saved={withIgnore(f, site.ignoreParams)}
                draft={withIgnore(edited, ignore)}
                host={site.hostname}
              />
            )}
          </fieldset>
        );
      })}
      {site.builtin && (
        <p className="text-xs text-zinc-500">
          Selectors you change here are kept as yours; Ghostify updates won’t replace them until you
          restore the built-in version.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-2 text-red-700 text-xs dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" className={btn} onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className={btnPrimary}>
          Save
        </button>
      </div>
    </form>
  );
}
