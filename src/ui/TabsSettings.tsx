import { Ellipsis, RotateCcw } from 'lucide-react';
import {
  BUILTIN_TABS,
  INBOX,
  MAX_TAB_LABEL,
  pageTabs,
  type TabDef,
  type TabSettings,
  tabLabel,
} from '../store/tabs';
import { IconButton } from './ItemCard';
import { card, field } from './kit';
import { OrderList } from './OrderList';
import { shortLabel } from './short-label';
import { tabIcon } from './TabIcon';
import { useSettings } from './useSettings';

const InboxIcon = tabIcon(INBOX);

/** The popup's tab bar as it shows: three tabs, then More with the rest. */
function TabsPreview({ tabs }: { tabs: TabSettings }) {
  const ids = tabs.popup;
  if (!ids.length)
    return <p className="mt-3 text-sm text-zinc-500">No tabs: the popup shows Inbox's items.</p>;
  const shown = ids.length > 3 ? ids.slice(0, 3) : ids;
  const more = ids.slice(shown.length);
  return (
    <div
      role="img"
      aria-label="Popup tabs preview"
      className="mt-3 flex w-[388px] max-w-full rounded-xl bg-zinc-100 p-2 dark:bg-zinc-900"
    >
      {shown.map((id) => {
        const Icon = tabIcon(id);
        const s = shortLabel(tabLabel(tabs, id));
        return (
          <span key={id} title={s.title} className={SLOT}>
            <Icon className="size-5" />
            <span className="whitespace-nowrap">{s.text}</span>
          </span>
        );
      })}
      {more.length > 0 && (
        <span title={more.map((id) => tabLabel(tabs, id)).join(', ')} className={SLOT}>
          <Ellipsis className="size-5" />
          <span>More</span>
        </span>
      )}
    </div>
  );
}

const SLOT =
  'flex min-w-0 flex-1 flex-col items-center gap-0.5 py-1 text-xs text-zinc-600 dark:text-zinc-300';

/** One tab: its icon and name; a built-in tab's name resets to its own. */
function TabRow({ tab, onRename }: { tab: TabDef; onRename(label: string): void }) {
  const Icon = tabIcon(tab.id);
  const own = BUILTIN_TABS.find((b) => b.id === tab.id)?.label;
  return (
    <li className="flex items-center gap-2">
      <Icon className="size-4 shrink-0 text-zinc-400" />
      <input
        aria-label={`Name of ${own ?? tab.label}`}
        value={tab.label}
        maxLength={MAX_TAB_LABEL}
        onChange={(e) => onRename(e.target.value)}
        className={`${field} flex-1`}
      />
      {own && tab.label !== own && (
        <IconButton label={`Reset ${own}'s name`} onClick={() => onRename(own)}>
          <RotateCcw className="size-4" />
        </IconButton>
      )}
    </li>
  );
}

/** Settings → Tabs: the popup's tabs and their order, and the lists' names. */
export function TabsSettings() {
  const [settings, update] = useSettings();
  if (!settings) return null;
  const tabs = settings.tabs;
  const set = (p: Partial<TabSettings>) => update({ ...settings, tabs: { ...tabs, ...p } });
  const entry = (id: string) => ({ id, label: tabLabel(tabs, id) });
  return (
    <section className="flex flex-col gap-4">
      <section aria-label="Popup tabs" className={card}>
        <h2 className="font-semibold">Popup tabs</h2>
        <p className="mb-3 text-sm text-zinc-500">
          The popup's tabs in order: the first three show, the rest are under More. Tabs left out
          are only on the Ghostify page, after these. The popup opens on the first.
        </p>
        <OrderList
          items={tabs.popup.map(entry)}
          addable={pageTabs(tabs)
            .filter((id) => !tabs.popup.includes(id))
            .map(entry)}
          noun="the popup"
          split={tabs.popup.length > 3 ? 3 : undefined}
          onChange={(popup) => set({ popup })}
        />
        <TabsPreview tabs={tabs} />
      </section>

      <section aria-label="Tabs" className={card}>
        <h2 className="font-semibold">Tabs</h2>
        <p className="mb-3 text-sm text-zinc-500">
          The lists posts are kept in. Actions add to them (the “Add to tab” step); rename them
          here. Inbox is the first items of Later, so it has no name of its own.
        </p>
        <ul className="flex flex-col gap-2">
          <li className="flex items-center gap-2 text-sm text-zinc-500">
            <InboxIcon className="size-4 shrink-0 text-zinc-400" />
            <span className="px-2.5 py-1.5">Inbox</span>
          </li>
          {tabs.list.map((t) => (
            <TabRow
              key={t.id}
              tab={t}
              onRename={(label) =>
                set({ list: tabs.list.map((x) => (x.id === t.id ? { ...x, label } : x)) })
              }
            />
          ))}
        </ul>
      </section>
    </section>
  );
}
