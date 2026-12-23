import {
  type ItemStructure,
  type PermalinkCandidate,
  type PermalinkParam,
  partCoverage,
  type Selector,
  type StructurePart,
} from 'feedgrab';
import { Plus, Trash2 } from 'lucide-react';
import {
  optionIndex,
  optionLabel,
  paramOptions,
  toggleIgnored,
  toggleParam,
} from '../../sites/links';
import { defaultReference, suggestParts } from '../../sites/structure';
import { IconButton } from '../IconButton';
import { btn, field } from '../kit';

/** A CSS or XPath selector. */
export function SelectorField(props: {
  label: string;
  value: Selector;
  placeholder?: string;
  onChange(s: Selector): void;
}) {
  const { label, value, placeholder, onChange } = props;
  return (
    <div className="flex gap-2">
      <select
        aria-label={`${label} type`}
        value={value.type}
        onChange={(e) => onChange({ ...value, type: e.target.value as Selector['type'] })}
        className={field}
      >
        <option value="css">CSS</option>
        <option value="xpath">XPath</option>
      </select>
      <input
        aria-label={label}
        value={value.value}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(e) => onChange({ ...value, value: e.target.value })}
        className={`${field} min-w-0 flex-1 font-mono text-xs`}
      />
    </div>
  );
}

/** The post link: one the sample suggests, a selector, or automatic. */
export function LinkField(props: {
  label: string;
  value: Selector;
  options: PermalinkCandidate[];
  base: string;
  onChange(s: Selector): void;
}) {
  const { label, value, options, base, onChange } = props;
  const j = optionIndex(options, value);
  const choice = !value.value.trim() ? 'auto' : j >= 0 ? String(j) : 'custom';
  return (
    <>
      {options.length > 0 && (
        <select
          aria-label={`${label} choice`}
          value={choice}
          onChange={(e) => {
            const v = e.target.value;
            const o = options[Number(v)];
            if (v === 'auto') onChange({ type: 'css', value: '' });
            else if (o) onChange({ ...o.selector });
          }}
          className={`${field} min-w-0 text-xs`}
        >
          {options.map((o, i) => (
            <option key={o.url} value={i}>
              {optionLabel(o, base)}
            </option>
          ))}
          <option value="custom">Custom selector</option>
          <option value="auto">Automatic</option>
        </select>
      )}
      <SelectorField label={label} value={value} onChange={onChange} placeholder="Automatic" />
    </>
  );
}

/**
 * Checkboxes for the post link's query parameters that identify a post: the site's choice
 * (unticked = ignored on every page of the site) or, with "Only this feed", the feed's own.
 */
export function ParamsField(props: {
  label: string;
  host: string;
  found: PermalinkParam[];
  params?: string[];
  ignore: string[];
  onChange(params?: string[]): void;
  onIgnore(ignore: string[]): void;
}) {
  const own = !!props.params;
  const options = paramOptions(props.found, props.params, props.ignore);
  if (!options.length) return null;
  const toggle = (name: string, kept: boolean) =>
    own
      ? props.onChange(toggleParam(options, name, kept))
      : props.onIgnore(toggleIgnored(props.ignore, name, kept));
  return (
    <fieldset className="flex flex-col gap-1 text-xs">
      <legend className="mb-0.5 text-zinc-500">
        {own
          ? 'Query parameters that identify a post in this feed'
          : `Query parameters that identify a post on ${props.host} (untick tracking ones; applies to every page of the site)`}
      </legend>
      {options.map((o) => (
        <label key={o.name} className="flex items-baseline gap-1.5 break-all">
          <input
            type="checkbox"
            aria-label={`${props.label}: keep ${o.name}`}
            checked={o.kept}
            onChange={(e) => toggle(o.name, e.target.checked)}
          />
          <code className="font-mono">
            {o.value === undefined ? o.name : `${o.name}=${o.value}`}
          </code>
          {o.note && <span className="text-zinc-500">{o.note}</span>}
        </label>
      ))}
      <label className="mt-0.5 flex items-baseline gap-1.5 text-zinc-500">
        <input
          type="checkbox"
          aria-label={`${props.label}: only this feed`}
          checked={own}
          onChange={(e) =>
            props.onChange(
              e.target.checked ? options.filter((o) => o.kept).map((o) => o.name) : undefined,
            )
          }
        />
        Only this feed (its own choice, not the site’s)
      </label>
    </fieldset>
  );
}

/**
 * The parts a post has. Items without a required part get no ghostify button, which keeps it
 * off ads and headings that share the item selector.
 */
export function StructureField(props: {
  label: string;
  structure?: ItemStructure;
  /** The sample's posts (empty without a sample). */
  posts: Element[];
  onChange(s?: ItemStructure): void;
}) {
  const { label, structure, posts, onChange } = props;
  const parts = structure?.parts ?? [];
  const set = (next: StructurePart[]) => onChange(next.length ? { parts: next } : undefined);
  const update = (j: number, p: StructurePart) => set(parts.with(j, p));
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="sr-only">{label}s</legend>
      {parts.length === 0 && (
        <p className="text-xs text-zinc-500">
          No parts saved, so every item gets the button.
          {posts.length > 0 && ' Suggest them from the sample, or add your own.'}
        </p>
      )}
      {parts.map((p, j) => {
        const name = `${label} ${j + 1}`;
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: parts have no id and are edited in place
          <div key={j} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  aria-label={`${name} required`}
                  checked={p.required}
                  onChange={(e) => update(j, { ...p, required: e.target.checked })}
                />
                Required
              </label>
              <span className="font-medium">{p.label ?? 'part'}</span>
              {posts.length > 0 && (
                <span className="text-zinc-500">
                  in {partCoverage(posts, p)} of {posts.length} sample posts
                </span>
              )}
              <span className="flex-1" />
              <IconButton label={`Remove ${name}`} onClick={() => set(parts.toSpliced(j, 1))}>
                <Trash2 className="size-3.5" />
              </IconButton>
            </div>
            <SelectorField
              label={`${name} selector`}
              value={p.selector}
              onChange={(selector) => update(j, { ...p, selector })}
            />
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`${btn} text-xs`}
          onClick={() => set([...parts, { selector: { type: 'css', value: '' }, required: true }])}
        >
          <Plus className="size-3.5" /> Add part
        </button>
        {posts.length > 0 && (
          <button
            type="button"
            className={`${btn} text-xs`}
            onClick={() => set(suggestParts(posts, defaultReference(posts, structure)))}
          >
            Suggest from sample
          </button>
        )}
      </div>
    </fieldset>
  );
}
