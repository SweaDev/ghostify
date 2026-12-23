import { ChevronRight, Download, Search, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { syncFeedSettings } from '../../sites/feed-settings';
import { mergeSites, parseSitesJson, serializeSites } from '../../sites/io';
import type { Site } from '../../sites/model';
import { changeSites, saveSite } from '../../sites/registry';
import { downloadJson } from '../download';
import { Switch } from '../Switch';
import { useSites } from '../useSites';
import { BuiltIn, input } from './bits';
import { SiteDetail } from './SiteDetail';

const siteHref = (id: string) => `#sites/${encodeURIComponent(id)}`;

function SiteRow({ site }: { site: Site }) {
  const pages = site.profiles.length;
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Switch
        checked={site.enabled}
        label={`Enable ${site.label}`}
        onChange={(enabled) => void saveSite({ ...site, enabled })}
      />
      <a
        href={siteHref(site.id)}
        className="group flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-ghost-500"
      >
        <span className="min-w-0 flex-1 truncate">
          <span className="font-medium group-hover:text-ghost-600 dark:group-hover:text-ghost-300">
            {site.label}
          </span>
          <span className="ml-2 text-sm text-zinc-500">{site.hostname}</span>
          {site.builtin && (
            <span className="ml-2">
              <BuiltIn />
            </span>
          )}
        </span>
        <span className="shrink-0 text-xs text-zinc-500">
          {pages} page{pages === 1 ? '' : 's'}
        </span>
        <ChevronRight className="size-4 shrink-0 text-zinc-400 group-hover:text-ghost-500" />
      </a>
    </li>
  );
}

function SiteList({ sites }: { sites: Site[] }) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string>();
  const file = useRef<HTMLInputElement>(null);

  const q = query.trim().toLowerCase();
  const shown = q
    ? sites.filter((s) => `${s.label} ${s.hostname}`.toLowerCase().includes(q))
    : sites;

  const exportSites = () => downloadJson('ghostify-sites.json', serializeSites(sites));
  const importSites = async (f: File) => {
    try {
      const incoming = parseSitesJson(await f.text());
      await changeSites((now) => mergeSites(now, incoming));
      await syncFeedSettings();
      setError(undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-sm text-zinc-500">
          Ghostify works on these sites. Add a site from the toolbar popup while you are on it.
        </p>
        <button
          type="button"
          onClick={exportSites}
          className={`${input} inline-flex items-center gap-1.5`}
        >
          <Download className="size-4" /> Export
        </button>
        <button
          type="button"
          onClick={() => file.current?.click()}
          className={`${input} inline-flex items-center gap-1.5`}
        >
          <Upload className="size-4" /> Import
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json"
          aria-label="Import sites file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importSites(f);
            e.target.value = '';
          }}
        />
      </div>
      {error && (
        <p className="rounded-lg bg-red-50 p-2 text-red-700 text-sm dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}
      <label className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="search"
          aria-label="Search sites"
          placeholder={`Search ${sites.length} site${sites.length === 1 ? '' : 's'}…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm outline-none transition focus:border-ghost-400 focus:ring-2 focus:ring-ghost-200 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:ring-ghost-900"
        />
      </label>
      {shown.length > 0 ? (
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/60">
          {shown.map((s) => (
            <SiteRow key={s.id} site={s} />
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-zinc-500">
          {q ? `No sites match “${query.trim()}”.` : 'No sites yet.'}
        </p>
      )}
    </section>
  );
}

/** Sites settings: a searchable list at `#sites`, one page per site at `#sites/<id>`. */
export function SitesSettings({ sub }: { sub?: string }) {
  const sites = useSites();
  if (!sites) return null;
  return sub ? <SiteDetail id={sub} sites={sites} /> : <SiteList sites={sites} />;
}
