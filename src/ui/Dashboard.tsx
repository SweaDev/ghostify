import { useLiveQuery } from 'dexie-react-hooks';
import { Activity, Pause, Settings, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { browser } from 'wxt/browser';
import { sendMessage } from '../messaging';
import type { TopAction } from '../store/actions';
import type { GhostItem, ItemState } from '../store/db';
import { db } from '../store/db';
import { expireSnoozes, restore, snapshot, unghost } from '../store/items';
import { DEFAULT_SETTINGS } from '../store/settings';
import { pageTabs, tabGlyph, tabLabel } from '../store/tabs';
import { AiActivity } from './AiActivity';
import { BulkBar } from './BulkBar';
import { EMPTY, emptyFor, type View } from './empty-states';
import { FilterBar, type Filters } from './FilterBar';
import { GhostIcon, GhostMark } from './GhostIcon';
import { ItemDetail, type ViewerTab } from './ItemDetail';
import { ItemList } from './ItemList';
import { LaterList } from './LaterList';
import { viewerHash } from './open';
import { QueueList } from './QueueList';
import { RekeyBanner } from './RekeyBanner';
import { sortItems } from './sort';
import { Tabs } from './Tabs';
import { useToast } from './Toast';
import { useActiveCount, useAiPaused } from './useAi';
import { useDialogFocus } from './useDialogFocus';
import { useItemActions } from './useItemActions';
import { useCounts, useHosts, useItems } from './useItems';
import { useSettings } from './useSettings';

function HeaderButton(props: {
  label: string;
  onClick(): void;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      aria-pressed={props.pressed}
      onClick={props.onClick}
      className="relative inline-flex items-center gap-1.5 rounded-xl p-2 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 aria-pressed:bg-ghost-50 aria-pressed:text-ghost-700 dark:text-zinc-300 dark:aria-pressed:bg-ghost-900/40 dark:aria-pressed:text-ghost-200 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
    >
      {props.children}
    </button>
  );
}

/** Header button for the AI activity drawer: shows how many jobs are active, or that AI is paused. */
function AiButton(props: { open: boolean; onClick(): void }) {
  const n = useActiveCount() ?? 0;
  const paused = useAiPaused();
  return (
    <HeaderButton label="AI activity" pressed={props.open} onClick={props.onClick}>
      {paused ? <Pause className="size-5 text-amber-500" /> : <Activity className="size-5" />}
      {n > 0 && (
        <span
          className={`absolute -top-0.5 -right-0.5 min-w-4 rounded-full px-1 text-center font-semibold text-[10px] text-white leading-4 ${
            paused ? 'bg-amber-500' : 'animate-pulse bg-ghost-500'
          }`}
        >
          {n}
        </span>
      )}
    </HeaderButton>
  );
}

function ActivityDrawer(props: { onClose(): void }) {
  const ref = useRef<HTMLElement>(null);
  useDialogFocus(ref);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && props.onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [props.onClose]);
  return (
    <div className="fixed inset-0 z-30 flex justify-end">
      <button
        type="button"
        aria-label="Close AI activity"
        className="absolute inset-0 cursor-default bg-zinc-950/20"
        onClick={props.onClose}
      />
      <aside
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="AI activity"
        className="relative flex outline-none h-full w-full max-w-lg flex-col gap-3 bg-white p-4 shadow-2xl dark:bg-zinc-950"
      >
        <div className="flex items-center gap-2">
          <Activity className="size-5 text-ghost-500" />
          <h2 className="font-semibold">AI activity</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={props.onClose}
            className="ml-auto rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <X className="size-4" />
          </button>
        </div>
        <AiActivity compact />
      </aside>
    </div>
  );
}

/** Regenerates an item's summary; a failure (no model, model not downloaded) is shown. */
const regenerate = (key: string, show: (message: string) => void) =>
  sendMessage('enrich', { key }).catch((e: unknown) =>
    show(`Couldn't regenerate: ${e instanceof Error ? e.message : String(e)}`),
  );

/** One item's viewer as a whole page (`dashboard.html#item=<key>`). */
function ViewerPage(props: { itemKey: string; tab?: ViewerTab; onBack(): void }) {
  const item = useLiveQuery(() => db.items.get(props.itemKey), [props.itemKey], null);
  const [settings] = useSettings();
  const toast = useToast();
  useEffect(() => {
    if (item) document.title = `${item.title} · Ghostify`;
  }, [item]);
  if (item === null) return null;
  if (!item)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-zinc-500">
        <GhostIcon className="size-12 opacity-60 grayscale" />
        This ghost is gone (it was unghostified).
        <button type="button" className="text-ghost-600 hover:underline" onClick={props.onBack}>
          Back to Ghostify
        </button>
      </div>
    );
  return (
    <>
      <ItemDetail
        page
        item={item}
        initialTab={props.tab}
        aiEnabled={settings?.ai.enabled}
        onClose={props.onBack}
        onRegenerate={
          settings?.ai.enabled ? () => void regenerate(item.key, toast.show) : undefined
        }
      />
      {toast.view}
    </>
  );
}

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
  const [chosen, setTabState] = useState<View>();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const setTab = (t: View) => {
    setTabState(t);
    setSelected(new Set());
  };
  const onSelect = (item: GhostItem, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(item.key);
      else next.delete(item.key);
      return next;
    });
  const counts = useCounts();
  const [settings, setSettings] = useSettings();
  const toast = useToast();
  const tabSettings = settings?.tabs ?? DEFAULT_SETTINGS.tabs;
  const order = pageTabs(tabSettings);
  // It opens on the popup's first tab (Queued unless moved or turned off there).
  const tab: View = chosen ?? ((order[0] ?? 'queued') as View);
  const state: ItemState = tab;
  const [search, setSearch] = useState<Filters>({ text: '', host: '' });
  // The semantic toggle is saved in settings so the page reopens with it.
  const filters: Filters = { ...search, semantic: settings?.ui.semantic };
  const setFilters = ({ semantic, ...f }: Filters) => {
    setSearch(f);
    if (settings && !!semantic !== settings.ui.semantic)
      setSettings({ ...settings, ui: { ...settings.ui, semantic: !!semantic } });
  };
  const [openKey, setOpenKey] = useState<string>();
  const keywordItems = useItems({
    state,
    text: filters.semantic ? undefined : filters.text,
    host: filters.host || undefined,
    tag: filters.tag,
    kind: filters.kind,
  });
  const sort = settings?.ui.sort;
  const semanticOn = !!(settings?.ai.enabled && filters.semantic && filters.text.trim());
  const [semantic, setSemantic] = useState<{ items: GhostItem[]; fallback: boolean }>();
  useEffect(() => {
    if (!semanticOn) return setSemantic(undefined);
    let live = true;
    const q = { state, host: filters.host || undefined, tag: filters.tag, kind: filters.kind };
    void sendMessage('searchSemantic', { query: filters.text, filters: q }).then(
      (r) => {
        if (live) setSemantic(r);
      },
      (e: unknown) => {
        // No results rather than a search that never ends, and say why.
        if (!live) return;
        setSemantic({ items: [], fallback: false });
        toast.show(`Semantic search failed: ${e instanceof Error ? e.message : String(e)}`);
      },
    );
    return () => {
      live = false;
    };
  }, [semanticOn, filters.text, filters.host, filters.tag, filters.kind, state, toast.show]);
  const onTag = (tag: string) => setSearch((f) => ({ ...f, tag: f.tag === tag ? undefined : tag }));
  const hosts = useHosts();
  const found = semanticOn ? semantic?.items : keywordItems;
  const ranked = semanticOn && !semantic?.fallback;
  const filtering = !!(filters.text || filters.host || filters.tag || filters.kind);
  // Later keeps its own order and Queued its days unless searched or filtered.
  const ordered = state === 'later' && !filtering;
  const byDay = state === 'queued' && !filtering;
  const items = useMemo(
    // Waits for settings, so a saved sort doesn't reorder the list after it shows.
    () =>
      ordered || byDay
        ? found
        : found && sort && sortItems(found, sort, { text: filters.text, ranked }),
    [found, sort, filters.text, ranked, ordered, byDay],
  );
  // Read by key, so the viewer stays open when its item leaves the filtered list (e.g. moved to Later).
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
  const { remove, actions: cardActions, note: cardNote } = useItemActions(toast, topActions);
  const actions = (item: GhostItem) => cardActions(item);
  const note = (item: GhostItem) => cardNote(item, now);
  /** The shown items that are selected (items that left the list drop out). */
  const shownItems = items ?? [];
  const picked = shownItems.filter((i) => selected.has(i.key));
  const runAll = async (action: TopAction) => {
    const keys = picked.map((i) => i.key);
    setSelected(new Set());
    let failed = 0;
    for (const key of keys)
      await sendMessage('runAction', { key, actionId: action.id }).catch(() => failed++);
    toast.show(
      `${action.label}: ${keys.length - failed} done${failed ? `, ${failed} failed` : ''}`,
      {
        label: 'Undo',
        run: () => keys.forEach((key) => void sendMessage('undoAction', { key })),
      },
    );
  };
  const unghostAll = async () => {
    const snaps = (await Promise.all(picked.map((i) => snapshot(i.key)))).filter((x) => !!x);
    setSelected(new Set());
    for (const i of picked) await unghost(i.key);
    toast.show(`Unghostified ${snaps.length}. They show on the site again.`, {
      label: 'Undo',
      run: () => snaps.forEach((x) => void restore(x)),
    });
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-ghost-50/60 to-transparent dark:from-ghost-900/20">
      <header className="sticky top-0 z-10 border-zinc-200/70 border-b bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <GhostMark className="size-8 drop-shadow-sm" />
            <h1 className="font-semibold text-xl tracking-tight">Ghostify</h1>
          </div>
          <nav className="order-last w-full sm:order-none sm:ml-auto sm:w-auto">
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
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:ml-0">
            {settings?.ai.enabled && (
              <AiButton open={activity} onClick={() => setActivity(!activity)} />
            )}
            <HeaderButton label="Settings" onClick={() => void browser.runtime.openOptionsPage()}>
              <Settings className="size-5" />
            </HeaderButton>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        <RekeyBanner onDone={(m) => toast.show(m)} />
        <div className="mb-6">
          <FilterBar
            hosts={hosts ?? []}
            semanticAvailable={settings?.ai.enabled}
            value={filters}
            onChange={setFilters}
            sort={sort ?? DEFAULT_SETTINGS.ui.sort}
            onSort={(s) =>
              settings && setSettings({ ...settings, ui: { ...settings.ui, sort: s } })
            }
          />
          {semantic?.fallback && (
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
        {semanticOn && !semantic && (
          <p className="px-2 py-6 text-center text-sm text-zinc-500">Searching…</p>
        )}
        <BulkBar
          count={picked.length}
          shown={shownItems.length}
          actions={topActions}
          onAll={() => setSelected(new Set(shownItems.map((i) => i.key)))}
          onClear={() => setSelected(new Set())}
          onRun={(a) => void runAll(a)}
          onUnghost={() => void unghostAll()}
        />
        {byDay ? (
          <QueueList
            selected={selected}
            onSelect={onSelect}
            items={items}
            now={now}
            actions={actions}
            note={note}
            onUnghost={(i) => void remove(i)}
            onOpen={(i) => setOpenKey(i.key)}
            onTag={onTag}
            activeTag={filters.tag}
          />
        ) : ordered ? (
          <LaterList
            selected={selected}
            onSelect={onSelect}
            items={items}
            empty={EMPTY.later}
            actions={actions}
            note={note}
            onUnghost={(i) => void remove(i)}
            onOpen={(i) => setOpenKey(i.key)}
            onTag={onTag}
            activeTag={filters.tag}
          />
        ) : (
          <ItemList
            selected={selected}
            onSelect={onSelect}
            items={items}
            empty={
              filtering
                ? { title: 'No matches', hint: 'Try other words or another site.' }
                : emptyFor(tab, tabLabel(tabSettings, tab))
            }
            actions={actions}
            note={note}
            onUnghost={(i) => void remove(i)}
            onOpen={(i) => setOpenKey(i.key)}
            onTag={onTag}
            activeTag={filters.tag}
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
            onTag(t);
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
