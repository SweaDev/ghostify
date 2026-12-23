import { useId } from 'react';
import type { Site } from '../sites/model';
import { field } from './kit';
import { Switch } from './Switch';

/** "Applies to": all sites, or one site that may have its own settings. */
export function SiteScopePicker(props: {
  sites: Site[] | undefined;
  value: string;
  onChange(id: string): void;
  /** Suffix for a site with its own settings, e.g. "own position". */
  own(id: string): string | undefined;
}) {
  const id = useId();
  return (
    <span className="flex items-center gap-3 text-sm">
      <label htmlFor={id} className="text-zinc-600 dark:text-zinc-300">
        Applies to
      </label>
      <select
        id={id}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={field}
      >
        <option value="">All sites</option>
        {props.sites?.map((s) => {
          const own = props.own(s.id);
          return (
            <option key={s.id} value={s.id}>
              {s.label}
              {own ? ` (${own})` : ''}
            </option>
          );
        })}
      </select>
    </span>
  );
}

/**
 * Switch that gives a site its own copy of a setting, or returns it to the all-sites one; with
 * `feed`, that feed of the site its own, or the site's.
 */
export function OwnSwitch(props: {
  site: Site;
  /** A feed's name. */
  feed?: string;
  /** What is overridden, e.g. "position". */
  noun: string;
  on: boolean;
  onChange(on: boolean): void;
}) {
  const { site, feed, noun, on } = props;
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
