import { useId, useState } from 'react';
import type { Site } from '../sites/model';
import { feedKey, resolveScoped, type Scoped } from '../store/feed-key';
import { field } from './kit';
import { Switch } from './Switch';

/** What a setting on screen applies to: all sites (empty), a site, or one of its feeds by name. */
export interface Scope {
  site?: Site;
  feed?: string;
}

const siteFeeds = (site: Site) =>
  site.profiles.flatMap((e) =>
    e.profile.feeds.flatMap((f) => (f.name ? [{ name: f.name, path: e.profile.pathPattern }] : [])),
  );

/** The picked scope; a site or feed that is gone falls back to all sites or all its feeds. */
export function useScope(sites: Site[] | undefined) {
  const [picked, setPicked] = useState({ site: '', feed: '' });
  const site = sites?.find((s) => s.id === picked.site);
  const feed = site && siteFeeds(site).find((f) => f.name === picked.feed)?.name;
  const scope: Scope = { site, feed };
  return {
    scope,
    pickSite: (id: string) => setPicked({ site: id, feed: '' }),
    pickFeed: (name: string) => setPicked({ site: picked.site, feed: name }),
  };
}

/** "Applies to": all sites or one site, then all of its feeds or one, each with what it has of its own. */
export function ScopePicker(props: {
  sites: Site[] | undefined;
  scope: Scope;
  pickSite(id: string): void;
  pickFeed(name: string): void;
  /** Suffix for a site, or a feed of it, with its own settings, e.g. "own position". */
  own(siteId: string, feed?: string): string | undefined;
}) {
  const ids = { site: useId(), feed: useId() };
  const { site, feed } = props.scope;
  const suffix = (own?: string) => (own ? ` (${own})` : '');
  const feeds = site ? siteFeeds(site) : [];
  const label = 'shrink-0 text-zinc-600 dark:text-zinc-300';
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2 text-sm">
      <span className="flex min-w-0 items-center gap-3">
        <label htmlFor={ids.site} className={label}>
          Applies to
        </label>
        <select
          id={ids.site}
          value={site?.id ?? ''}
          onChange={(e) => props.pickSite(e.target.value)}
          className={`${field} min-w-0`}
        >
          <option value="">All sites</option>
          {props.sites?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
              {suffix(props.own(s.id))}
            </option>
          ))}
        </select>
      </span>
      {site && !!feeds.length && (
        <span className="flex min-w-0 items-center gap-3">
          <label htmlFor={ids.feed} className={label}>
            Feed
          </label>
          <select
            id={ids.feed}
            value={feed ?? ''}
            onChange={(e) => props.pickFeed(e.target.value)}
            className={`${field} min-w-0`}
          >
            <option value="">All feeds of {site.label}</option>
            {feeds.map((f) => (
              <option key={f.name} value={f.name}>
                {`${f.name} · ${f.path}`}
                {suffix(props.own(site.id, f.name))}
              </option>
            ))}
          </select>
        </span>
      )}
    </span>
  );
}

/** "own a, b and c" for a scope picker (nothing: undefined). */
export function ownList(parts: (string | false | undefined)[]): string | undefined {
  const own = parts.filter((p): p is string => !!p);
  const last = own.pop();
  return last && `own ${own.length ? `${own.join(', ')} and ${last}` : last}`;
}

/** One setting at a scope: its value there, whether the scope has its own, and how to change it. */
export interface ScopedValue<T> {
  value: T;
  /** The scope sets the value itself: all sites always do. */
  editable: boolean;
  set(value: T): void;
  /** Gives the site or feed its own copy of what it uses now, or returns it to that. */
  setOwn(on: boolean): void;
}

export function scopedValue<T>(
  s: Scoped<T>,
  { site, feed }: Scope,
  save: (next: Partial<Scoped<T>>) => void,
): ScopedValue<T> {
  const level = site && (feed ? 'feeds' : 'sites');
  const key = site ? (feed ? feedKey(site.id, feed) : site.id) : '';
  const own = level && s[level][key];
  const put = (v?: T) => {
    if (!level) return;
    const { [key]: _, ...rest } = s[level];
    save({ [level]: v === undefined ? rest : { ...rest, [key]: v } } as Partial<Scoped<T>>);
  };
  return {
    value: resolveScoped(s, site?.id, feed),
    editable: !level || own !== undefined,
    set: (v) => (level ? put(v) : save({ all: v })),
    setOwn: (on) => put(on ? resolveScoped(s, feed && site?.id) : undefined),
  };
}

/**
 * Switch that gives the site or feed in scope its own copy of a setting, or returns it to the one
 * it inherits (the all-sites one, or a feed's site's). Nothing for all sites.
 */
export function OwnSwitch(props: {
  scope: Scope;
  /** What is overridden, e.g. "position". */
  noun: string;
  on: boolean;
  onChange(on: boolean): void;
}) {
  const { noun, on } = props;
  const { site, feed } = props.scope;
  if (!site) return null;
  const own = feed ? `Own ${noun} for ${feed}` : `Own ${noun} on ${site.label}`;
  return (
    <span className="flex items-center gap-2 text-sm">
      <Switch checked={on} label={own} onChange={props.onChange} />
      <span className="text-zinc-500">
        {on ? own : feed ? `Uses the ${noun} of ${site.label}` : `Uses the all-sites ${noun}`}
      </span>
    </span>
  );
}
