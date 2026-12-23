import {
  describeFeed,
  type FeedItem,
  type FieldName,
  partCoverage,
  partText,
  structureCoverage,
  suggestFields,
} from 'feedgrab';
import { extractItem } from '../feed/extract';
import {
  linkOptions,
  linkParams,
  NO_SELECTOR,
  optionIndex,
  optionLabel,
  paramOptions,
  withIgnore,
} from '../sites/links';
import { poolAround, startingParts, withStructure } from '../sites/structure';
import type { Draft, Drafts } from './drafts';
import type { FieldRow, GrabContent, PartRow } from './protocol';

const FIELDS: FieldName[] = [
  'title',
  'text',
  'author',
  'publishedAt',
  'image',
  'mediaUrl',
  'embedUrl',
  'poster',
  'duration',
];

/** The page a session is on. */
export interface GrabPage {
  doc: Document;
  url: string;
  host: string;
  /** Query parameters the site ignores. */
  ignore: string[];
}

/**
 * What the content step shows about a feed: its type, fields, post link and parts, as its reference
 * post has them. The first time, the draft gets the parts its posts share.
 */
export function describeContent(draft: Draft, drafts: Drafts, page: GrabPage): GrabContent {
  const { url: base, ignore } = page;
  const check = drafts.check(draft.descriptor);
  const { items } = check;
  const els = items.map((i) => i.element);
  const ref = Math.min(Math.max(0, draft.reference), Math.max(0, els.length - 1));
  draft.reference = ref;
  if (!draft.shaped && els.length) {
    draft.shaped = true;
    const parts = startingParts(els, ref, draft.descriptor.structure);
    if (parts.length) draft.descriptor = withStructure(draft.descriptor, { parts });
  }
  const d = draft.descriptor;
  const reference = els[ref];
  const desc = describeFeed(page.doc, withIgnore(d, ignore), {
    baseUrl: base,
    ...(reference && { reference }),
  });
  const suggested = reference
    ? suggestFields(poolAround(els, ref), { baseUrl: base, reference })
    : {};
  const fields: FieldRow[] = FIELDS.map((field) => {
    const f = desc.fields.find((x) => x.field === field);
    const rule = d.content?.fields?.[field];
    return {
      field,
      ...(f?.value !== undefined && { value: f.value }),
      coverage: f?.coverage ?? 0,
      ...(rule && { rule }),
      candidates: suggested[field] ?? [],
    };
  });
  const options = linkOptions(els, ref, base);
  const sel = d.permalink ?? NO_SELECTOR;
  const at = optionIndex(options, sel);
  const parts: PartRow[] = (d.structure?.parts ?? []).map((p) => ({
    selector: p.selector,
    ...(p.label && { label: p.label }),
    required: p.required,
    count: partCoverage(els, p),
    text: reference ? partText(reference, p) : '',
  }));
  const item = items[ref];
  return {
    feedId: d.id,
    type: desc.type,
    detected: desc.detected,
    declared: !!d.content?.type,
    kinds: desc.kinds,
    fields,
    items: els.length,
    reference: ref,
    ...(item && { preview: preview(item, page) }),
    link: {
      options: options.map((o) => ({ label: optionLabel(o, base), selector: o.selector })),
      selected: sel.value ? (at >= 0 ? at : -2) : -1,
      selector: sel,
      ...(item?.permalink && { opens: item.permalink }),
      found: sel.value ? check.withLink : items.filter((i) => i.permalink).length,
      params: paramOptions(linkParams(items, d, base), d.permalinkParams, ignore),
      own: !!d.permalinkParams,
    },
    parts,
    matching: structureCoverage(els, d.structure),
  };
}

/** The reference post as Ghostify would keep it. */
function preview(item: FeedItem, { host, url }: GrabPage): GrabContent['preview'] {
  const draft = extractItem(item, { host, siteId: '', view: 'any', baseUrl: url });
  return {
    kind: draft.kind ?? 'post',
    title: draft.title,
    excerpt: draft.excerpt,
    ...(draft.image && { image: draft.image }),
    ...(draft.author && { author: draft.author }),
    ...(draft.publishedAt && { publishedAt: draft.publishedAt }),
    ...(draft.media?.duration && { duration: draft.media.duration }),
    ...(draft.media?.provider && { provider: draft.media.provider }),
    ...(draft.url && { url: draft.url }),
  };
}

/** Image origins of the accepted feeds' first items, for the thumbnail permission. */
export function imageOriginsOf(drafts: Drafts): string[] {
  const out = new Set<string>();
  for (const [, draft] of drafts.accepted()) {
    for (const item of drafts.check(draft.descriptor).items.slice(0, 10)) {
      const c = item.content();
      const src = c.media?.poster ?? c.images[0]?.src;
      if (!src) continue;
      try {
        out.add(`${new URL(src).origin}/*`);
      } catch {}
    }
  }
  return [...out].sort();
}
