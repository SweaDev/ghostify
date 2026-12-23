import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useState } from 'react';
import { db, type GhostItem } from '../../store/db';
import { expireSnoozes } from '../../store/items';
import { DEFAULT_SETTINGS } from '../../store/settings';
import { pageTabs, tabGlyph, tabLabel } from '../../store/tabs';
import { BulkBar } from '../BulkBar';
import { EMPTY, emptyFor, type View } from '../empty-states';
import { FilterBar } from '../FilterBar';
import { ItemDetail, type ViewerTab } from '../ItemDetail';
import { ItemList, type ListProps } from '../ItemList';
import { LaterList } from '../LaterList';
import { viewerHash } from '../open';
import { QueueList } from '../QueueList';
import { RekeyBanner } from '../RekeyBanner';
import { Tabs } from '../Tabs';
import { useToast } from '../Toast';
import { useItemActions } from '../useItemActions';
import { useCounts, useHosts } from '../useItems';
import { useSettings } from '../useSettings';
import { ActivityDrawer } from './ActivityDrawer';
import { Header } from './Header';
import { useFeedItems } from './useFeedItems';
import { useSelection } from './useSelection';
import { regenerate, ViewerPage } from './ViewerPage';

/** The Ghostify page, or one item's viewer when the address names one. */
export function Dashboard() {
  const [hash, setHash] = useState(() => viewerHash());
  useEffect(() => {
    const on = () => setHash(viewerHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  if (hash.key)
    return (
      <ViewerPage
        itemKey={hash.key}
        tab={hash.tab as ViewerTab | undefined}
        onBack={() => {
          history.replaceState(null, '', location.pathname);
          document.title = 'Ghostify';
          setHash({});
        }}
      />
    );
  return <Feed />;
}

function Feed() {
  const [activity, setActivity] = useState(false);
  const closeActivity = useCallback(() => setActivity(false), []);
  const [chosen, setChosen] = useState<View>();
  const counts = useCounts();
  const hosts = useHosts();
  const [settings, setSettings] = useSettings();
  const toast = useToast();
  const tabSettings = settings?.tabs ?? DEFAULT_SETTINGS.tabs;
  const order = pageTabs(tabSettings);
  // It opens on the popup's first tab (Queued unless moved or turned off there).
  const tab: View = chosen ?? ((order[0] ?? 'queued') as View);
  const feed = useFeedItems(tab, settings, setSettings, toast.show);
  const { items, filters, ordered, byDay } = feed;
  const selection = useSelection(items ?? [], toast);
  const setTab = (t: View) => {
    setChosen(t);
    selection.clear();
  };

  // Read by key, so the viewer stays open when its item leaves the filtered list (e.g. moved to Later).
  const [openKey, setOpenKey] = useState<string>();
  const listed = items?.find((i) => i.key === openKey);
  const live = useLiveQuery(() => (openKey ? db.items.get(openKey) : undefined), [openKey]);
  const opened = openKey && live?.key === openKey ? live : listed;
  const closeDetail = useCallback(() => setOpenKey(undefined), []);
  // Snoozes also expire while this page is open (the background checks every few minutes).
  useEffect(() => {
    void expireSnoozes();
    const t = setInterval(() => void expireSnoozes(), 60_000);
    return () => clearInterval(t);
  }, []);

  const now = Date.now();
  const topActions = settings?.actions.list ?? DEFAULT_SETTINGS.actions.list;
  const { remove, actions, note } = useItemActions(toast, topActions);
  const list: ListProps = {
    items,
    actions,
    note: (item: GhostItem) => note(item, now),
    onUnghost: (i) => void remove(i),
    onOpen: (i) => setOpenKey(i.key),
    onTag: feed.toggleTag,
    activeTag: filters.tag,
    selected: selection.selected,
    onSelect: selection.select,
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-ghost-50/60 to-transparent dark:from-ghost-900/20">
      <Header
        ai={!!settings?.ai.enabled}
        activity={activity}
        onActivity={() => setActivity(!activity)}
      >
        <Tabs<View>
          active={tab}
          onChange={setTab}
          tabs={order.map((id) => ({
            key: id as View,
            label: tabLabel(tabSettings, id),
            glyph: tabGlyph(tabSettings, id),
            count: counts?.[id as keyof typeof counts],
          }))}
        />
      </Header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        <RekeyBanner onDone={(m) => toast.show(m)} />
        <div className="mb-6">
          <FilterBar
            hosts={hosts ?? []}
            semanticAvailable={settings?.ai.enabled}
            value={filters}
            onChange={feed.setFilters}
            sort={settings?.ui.sort ?? DEFAULT_SETTINGS.ui.sort}
            onSort={(s) =>
              settings && setSettings({ ...settings, ui: { ...settings.ui, sort: s } })
            }
          />
          {feed.fallback && (
            <p className="mt-2 text-amber-600 text-xs">
              Semantic search is unavailable (check Settings → AI); showing keyword matches.
            </p>
          )}
          {ordered && (
            <p className="mt-2 px-2 text-xs text-zinc-500">
              Later is in your order: drag the handles, or use Move to top and Move to bottom. The
              sort applies while you search or filter.
            </p>
          )}
          {byDay && (
            <p className="mt-2 px-2 text-xs text-zinc-500">
              Queued is grouped by the day you queued each post, the latest first. The sort applies
              while you search or filter.
            </p>
          )}
        </div>
        {feed.searching && (
          <p className="px-2 py-6 text-center text-sm text-zinc-500">Searching…</p>
        )}
        <BulkBar
          count={selection.count}
          shown={items?.length ?? 0}
          actions={topActions}
          onAll={selection.selectAll}
          onClear={selection.clear}
          onRun={(a) => void selection.runAll(a)}
          onUnghost={() => void selection.unghostAll()}
        />
        {byDay ? (
          <QueueList {...list} now={now} />
        ) : ordered ? (
          <LaterList {...list} empty={EMPTY.later} />
        ) : (
          <ItemList
            {...list}
            empty={
              feed.filtering
                ? { title: 'No matches', hint: 'Try other words or another site.' }
                : emptyFor(tab, tabLabel(tabSettings, tab))
            }
          />
        )}
      </main>
      {opened && (
        <ItemDetail
          key={opened.key}
          item={opened}
          actions={actions(opened)}
          onClose={closeDetail}
          onTag={(t) => {
            feed.toggleTag(t);
            closeDetail();
          }}
          aiEnabled={settings?.ai.enabled}
          onRegenerate={
            settings?.ai.enabled ? () => void regenerate(opened.key, toast.show) : undefined
          }
        />
      )}
      {activity && <ActivityDrawer onClose={closeActivity} />}
      {toast.view}
    </div>
  );
}
