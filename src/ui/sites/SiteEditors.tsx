import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { cleanParams } from '../../sites/links';
import type { LoginIndicator, Site } from '../../sites/model';
import { saveSite } from '../../sites/registry';
import { IconButton } from '../IconButton';
import { Switch } from '../Switch';
import { useSettings } from '../useSettings';
import { input } from './bits';

/** The element that tells whether you are logged in to the site. */
export function IndicatorEditor({ site }: { site: Site }) {
  const [sel, setSel] = useState(site.loginIndicator?.selector ?? '');
  const [when, setWhen] = useState<LoginIndicator['whenPresent']>(
    site.loginIndicator?.whenPresent ?? 'loggedIn',
  );
  const save = () =>
    void saveSite({
      ...site,
      loginIndicator: sel.trim() ? { selector: sel.trim(), whenPresent: when } : undefined,
    });
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-zinc-500">Login indicator</span>
      <input
        aria-label="Login indicator selector"
        placeholder="CSS selector, e.g. #user-menu"
        value={sel}
        onChange={(e) => setSel(e.target.value)}
        onBlur={save}
        className={`${input} min-w-56 flex-1 font-mono text-xs`}
      />
      <span className="text-zinc-500">when present means</span>
      <select
        aria-label="Indicator meaning"
        value={when}
        onChange={(e) => setWhen(e.target.value as LoginIndicator['whenPresent'])}
        onBlur={save}
        className={input}
      >
        <option value="loggedIn">logged in</option>
        <option value="loggedOut">logged out</option>
      </select>
    </div>
  );
}

/** The site's auto-ghostify rules. */
export function RulesEditor({ site }: { site: Site }) {
  const [draft, setDraft] = useState('');
  const [settings] = useSettings();
  const nli = settings?.ai.decision.provider === 'browser';
  const save = (rules: Site['rules']) => void saveSite({ ...site, rules });
  const add = () => {
    const criteria = draft.trim();
    if (!criteria) return;
    save([...site.rules, { id: `r_${Date.now().toString(36)}`, criteria, enabled: true }]);
    setDraft('');
  };
  return (
    <div className="flex flex-col gap-2 text-sm">
      <div>
        <span className="font-medium">Auto-ghostify rules</span>
        <span className="ml-2 text-xs text-zinc-500">
          Plain language, checked by the decision model when AI is on.
        </span>
        {nli && (
          <p className="mt-0.5 text-xs text-zinc-500">
            In-browser rule checks work best with short topics, like “crypto hype” or “an
            advertisement”.
          </p>
        )}
      </div>
      {site.rules.map((r) => (
        <div key={r.id} className="flex items-center gap-2">
          <Switch
            checked={r.enabled}
            label={`Enable rule ${r.criteria}`}
            onChange={(enabled) =>
              save(site.rules.map((x) => (x.id === r.id ? { ...x, enabled } : x)))
            }
          />
          <span className="flex-1">{r.criteria}</span>
          <IconButton
            label={`Delete rule ${r.criteria}`}
            onClick={() => save(site.rules.filter((x) => x.id !== r.id))}
          >
            <Trash2 className="size-3.5" />
          </IconButton>
        </div>
      ))}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          aria-label="New rule"
          placeholder="e.g. posts that are mostly self-promotion"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={`${input} flex-1`}
        />
        <button type="submit" className={`${input} inline-flex items-center gap-1`}>
          <Plus className="size-4" /> Add rule
        </button>
      </form>
    </div>
  );
}

/** The query parameters the site ignores in post links, and the feeds with their own choice. */
export function IgnoreEditor({ site }: { site: Site }) {
  const [draft, setDraft] = useState('');
  const ignore = site.ignoreParams ?? [];
  const save = (next: string[]) => {
    const { ignoreParams: _, ...rest } = site;
    void saveSite(next.length ? { ...rest, ignoreParams: next } : rest);
  };
  const add = () => {
    const names = cleanParams([...ignore, ...draft.split(/[\s,]+/)]);
    if (names.length !== ignore.length) save(names);
    setDraft('');
  };
  const own = site.profiles.flatMap((e) =>
    e.profile.feeds.flatMap((f) =>
      f.permalinkParams
        ? [
            `${f.name} (${e.profile.pathPattern}) keeps ${
              f.permalinkParams.length ? f.permalinkParams.join(', ') : 'no query'
            }`,
          ]
        : [],
    ),
  );
  return (
    <div className="flex flex-col gap-2 text-sm">
      <div>
        <span className="font-medium">Ignored query parameters</span>
        <span className="ml-2 text-xs text-zinc-500">
          Left out of post links on every page of this site, so the same post is recognised with or
          without them (like YouTube’s <code>pp</code>).
        </span>
      </div>
      {ignore.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {ignore.map((n) => (
            <li
              key={n}
              className="inline-flex items-center gap-1 rounded-full bg-zinc-100 py-0.5 pr-1 pl-2.5 font-mono text-xs dark:bg-zinc-800"
            >
              {n}
              <IconButton
                label={`Stop ignoring ${n}`}
                onClick={() => save(ignore.filter((x) => x !== n))}
              >
                <X className="size-3" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          aria-label="Query parameter to ignore"
          placeholder="e.g. pp, si"
          value={draft}
          spellCheck={false}
          onChange={(e) => setDraft(e.target.value)}
          className={`${input} flex-1 font-mono text-xs`}
        />
        <button type="submit" className={`${input} inline-flex items-center gap-1`}>
          <Plus className="size-4" /> Ignore
        </button>
      </form>
      {own.length > 0 && (
        <p className="text-xs text-zinc-500">
          Feeds with their own choice (edit the page to use the site’s): {own.join('; ')}.
        </p>
      )}
    </div>
  );
}
