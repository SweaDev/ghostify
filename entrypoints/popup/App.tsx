import { useLiveQuery } from 'dexie-react-hooks';
import { AppWindow, ArrowUpRight, Settings } from 'lucide-react';
import { useState } from 'react';
import { browser } from 'wxt/browser';
import { listLater } from '@/src/store/items';
import { DEFAULT_SETTINGS } from '@/src/store/settings';
import { INBOX, pageTabs, tabLabel } from '@/src/store/tabs';
import { CurrentSite } from '@/src/ui/CurrentSite';
import { EmptyState } from '@/src/ui/EmptyState';
import { emptyFor, type View } from '@/src/ui/empty-states';
import { GhostMark } from '@/src/ui/GhostIcon';
import { IconButton, ItemCard } from '@/src/ui/ItemCard';
import { openUrl } from '@/src/ui/open';
import { PageCard } from '@/src/ui/PageCard';
import { type PopupTab, PopupTabs } from '@/src/ui/PopupTabs';
import { ShowHiddenButton } from '@/src/ui/ShowHiddenButton';
import { tabIcon } from '@/src/ui/TabIcon';
import { useToast } from '@/src/ui/Toast';
import { useItemActions } from '@/src/ui/useItemActions';
import { useCounts, useItems } from '@/src/ui/useItems';
import { useSettings } from '@/src/ui/useSettings';

/** Items a popup list shows; the Ghostify page has them all. */
const LIMIT = 50;
/** Tabs in the bar; past them the last slot is More. */
const SLOTS = 4;

export function App() {
  const [picked, setTab] = useState<View>();
  const counts = useCounts();
  const [settings] = useSettings();
  const tabSettings = settings?.tabs ?? DEFAULT_SETTINGS.tabs;
  // It opens on its first tab (Inbox unless moved or turned off).
  const tab = picked ?? ((tabSettings.popup[0] ?? pageTabs(tabSettings)[0] ?? INBOX) as View);
  const inboxSize = settings?.actions.inboxSize ?? DEFAULT_SETTINGS.actions.inboxSize;
  const ordered = tab === 'inbox' || tab === 'later';
  // Inbox is the first Later items; Later keeps its own order.
  const later = useLiveQuery(
    () => (ordered ? listLater(tab === 'inbox' ? inboxSize : LIMIT) : undefined),
    [ordered, tab, inboxSize],
  );
  const listed = useItems({ state: ordered ? 'later' : tab, limit: LIMIT });
  const items = ordered ? later : listed;
  const toast = useToast();
  const { remove, actions, note } = useItemActions(
    toast,
    settings?.actions.list ?? DEFAULT_SETTINGS.actions.list,
  );
  const all: PopupTab<View>[] = tabSettings.popup.map((id) => ({
    key: id as View,
    label: tabLabel(tabSettings, id),
    Icon: tabIcon(id),
    count:
      id === INBOX
        ? counts && Math.min(counts.later, inboxSize)
        : counts?.[id as keyof typeof counts],
  }));
  const shown = all.length < SLOTS ? all : all.slice(0, SLOTS - 1);
  const more = all.slice(shown.length);
  const empty = emptyFor(tab, tabLabel(tabSettings, tab));
  return (
    <main className="flex max-h-[560px] w-[420px] flex-col">
      <header className="flex items-center gap-2 border-zinc-100 border-b px-4 py-3 dark:border-zinc-800">
        <GhostMark className="size-7 drop-shadow-sm" />
        <h1 className="font-semibold text-base">Ghostify</h1>
        <span className="ml-auto" />
        <ShowHiddenButton />
        <IconButton label="Settings" onClick={() => void browser.runtime.openOptionsPage()}>
          <Settings className="size-4" />
        </IconButton>
      </header>
      <CurrentSite />
      <PageCard toast={toast} />
      {all.length > 0 && (
        <PopupTabs<View> tabs={shown} more={more} active={tab} onChange={setTab} />
      )}
      <section role="tabpanel" className="flex-1 overflow-y-auto p-2">
        {tab === 'inbox' && !!items?.length && (
          <p className="px-2 pb-1 text-xs text-zinc-500">The next {inboxSize} from Later.</p>
        )}
        {items?.length === 0 && <EmptyState title={empty.title}>{empty.hint}</EmptyState>}
        {items?.map((item) => (
          <ItemCard
            key={item.key}
            item={item}
            compact
            actions={actions(item, tab === 'inbox')}
            note={note(item)}
            onUnghost={(i) => void remove(i)}
          />
        ))}
      </section>
      <footer className="flex gap-1.5 border-zinc-100 border-t p-2 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => {
            openUrl(browser.runtime.getURL('/dashboard.html'), 'tab');
            window.close();
          }}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ghost-500 px-3 py-2 font-medium text-sm text-white transition hover:bg-ghost-600"
        >
          Open Ghostify <ArrowUpRight className="size-4" />
        </button>
        <button
          type="button"
          title="Open Ghostify in a new window"
          aria-label="Open Ghostify in a new window"
          onClick={() => {
            openUrl(browser.runtime.getURL('/dashboard.html'), 'window');
            window.close();
          }}
          className="rounded-lg border border-zinc-200 px-2.5 text-zinc-600 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <AppWindow className="size-4" />
        </button>
      </footer>
      {toast.view}
    </main>
  );
}
