import { ChevronRight, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { builtinStatus, isPageCustomized, restorePage, shippedPages } from '../../sites/builtin';
import { syncFeedSettings } from '../../sites/feed-settings';
import { pageKey, type Site, type SiteProfileEntry } from '../../sites/model';
import { deleteSite, saveSite } from '../../sites/registry';
import { deleteSamples } from '../../store/samples';
import { IconButton } from '../IconButton';
import { btn, btnDanger, card } from '../kit';
import { Switch } from '../Switch';
import { BuiltIn, badge, VIEW_LABEL } from './bits';
import { PageForm } from './PageForm';
import { RestoreDialog } from './RestoreDialog';
import { IgnoreEditor, IndicatorEditor, RulesEditor } from './SiteEditors';
import { ThumbsEditor } from './ThumbsEditor';

function Breadcrumb({ current }: { current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm">
      <ol className="flex min-w-0 items-center gap-1 text-zinc-500">
        <li>
          <a href="#sites" className="rounded hover:text-ghost-600 dark:hover:text-ghost-300">
            Sites
          </a>
        </li>
        <ChevronRight className="size-3.5 shrink-0 text-zinc-400" aria-hidden />
        <li aria-current="page" className="truncate font-medium text-zinc-900 dark:text-zinc-100">
          {current}
        </li>
      </ol>
    </nav>
  );
}

/** One page of the site: what it holds, or its form while it is edited. */
function PageItem(props: {
  site: Site;
  index: number;
  entry: SiteProfileEntry;
  shipped?: SiteProfileEntry;
}) {
  const { site, index, entry: e, shipped } = props;
  const [editing, setEditing] = useState(false);
  const path = e.profile.pathPattern;
  const edited = shipped !== undefined && isPageCustomized(e, shipped);
  return (
    <li className="rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-900">
      {editing ? (
        <PageForm site={site} index={index} entry={e} onDone={() => setEditing(false)} />
      ) : (
        <>
          <div className="flex items-center gap-2">
            <code className="font-semibold">{path}</code>
            <span className={`${badge} bg-zinc-200 dark:bg-zinc-800`}>{VIEW_LABEL[e.view]}</span>
            {shipped && <BuiltIn />}
            {edited && (
              <span
                className={`${badge} bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300`}
              >
                edited
              </span>
            )}
            <span className="ml-auto" />
            {edited && (
              <IconButton
                label={`Restore built-in ${path}`}
                onClick={() => {
                  if (
                    confirm(
                      `Restore ${path} to its built-in view, path and selectors? Your changes to this page are lost.`,
                    )
                  )
                    void saveSite(restorePage(site, index)).then(() => syncFeedSettings());
                }}
              >
                <RotateCcw className="size-3.5" />
              </IconButton>
            )}
            <IconButton label={`Edit ${path}`} onClick={() => setEditing(true)}>
              <Pencil className="size-3.5" />
            </IconButton>
            <IconButton
              label={`Remove ${path}`}
              onClick={() =>
                void saveSite({
                  ...site,
                  profiles: site.profiles.filter((_, j) => j !== index),
                })
                  .then(() =>
                    deleteSamples(
                      site.id,
                      e.profile.feeds.map((f) => f.id),
                    ),
                  )
                  .then(() => syncFeedSettings())
              }
            >
              <Trash2 className="size-3.5" />
            </IconButton>
          </div>
          <ul className="mt-1.5 flex flex-col gap-0.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
            {e.profile.feeds.map((f) => (
              <li key={f.id}>
                <span className="font-sans font-medium text-zinc-800 dark:text-zinc-200">
                  {f.name}
                </span>{' '}
                {f.container.value} → {f.item.value}
                {f.permalink?.value && ` → link: ${f.permalink.value}`}
                {f.permalinkParams &&
                  ` (own query: ${f.permalinkParams.length ? f.permalinkParams.join(', ') : 'none'})`}
              </li>
            ))}
          </ul>
        </>
      )}
    </li>
  );
}

/** One site's page at `#sites/<id>`. */
export function SiteDetail({ id, sites }: { id: string; sites: Site[] }) {
  const site = sites.find((s) => s.id === id);
  if (!site)
    return (
      <section>
        <Breadcrumb current="Not found" />
        <p className="text-sm text-zinc-500">
          This site doesn’t exist anymore.{' '}
          <a href="#sites" className="text-ghost-600 underline">
            Back to all sites
          </a>
        </p>
      </section>
    );
  return <SiteDetailBody site={site} />;
}

function SiteDetailBody({ site }: { site: Site }) {
  const [restoring, setRestoring] = useState(false);
  const links = shippedPages(site);
  const status = builtinStatus(site);
  const ind = site.loginIndicator;
  return (
    <section className="flex flex-col gap-4">
      <div>
        <Breadcrumb current={site.label} />
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 font-semibold text-lg">
              {site.label}
              {site.builtin && <BuiltIn />}
            </h2>
            <p className="text-sm text-zinc-500">{site.hostname}</p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            {site.enabled ? 'Enabled' : 'Disabled'}
            <Switch
              checked={site.enabled}
              label={`Enable ${site.label}`}
              onChange={(enabled) => void saveSite({ ...site, enabled })}
            />
          </div>
          {status && (
            <button
              type="button"
              className={btn}
              disabled={!status.customized && status.ownPages.length === 0}
              title={
                status.customized || status.ownPages.length
                  ? undefined
                  : 'This site already matches its built-in settings'
              }
              onClick={() => setRestoring(true)}
            >
              <RotateCcw className="size-4" /> Restore built-in settings
            </button>
          )}
          {!site.builtin && (
            <button
              type="button"
              className={btnDanger}
              onClick={() => {
                if (!confirm(`Delete ${site.label}? Its selectors and rules are removed.`)) return;
                void deleteSite(site.id)
                  .then(() => deleteSamples(site.id))
                  .then(() => syncFeedSettings());
                location.replace('#sites');
              }}
            >
              <Trash2 className="size-4" /> Delete site
            </button>
          )}
        </div>
      </div>
      <div className={card}>
        <IndicatorEditor key={`${site.id}:${ind?.selector}:${ind?.whenPresent}`} site={site} />
      </div>
      <div className={card}>
        <IgnoreEditor site={site} />
      </div>
      <div className={card}>
        <ThumbsEditor site={site} />
      </div>
      <div className={card}>
        <RulesEditor site={site} />
      </div>
      <div className={`${card} flex flex-col gap-2`}>
        <h3 className="font-medium text-sm">
          Pages <span className="font-normal text-zinc-500">({site.profiles.length})</span>
        </h3>
        {site.profiles.length === 0 && (
          <p className="text-sm text-zinc-500">
            No pages yet. Add one from the toolbar popup while you are on the site.
          </p>
        )}
        <ul className="flex flex-col gap-2">
          {site.profiles.map((e, i) => (
            <PageItem key={pageKey(e)} site={site} index={i} entry={e} shipped={links[i]} />
          ))}
        </ul>
      </div>
      {restoring && status && (
        <RestoreDialog site={site} ownPages={status.ownPages} onClose={() => setRestoring(false)} />
      )}
    </section>
  );
}
