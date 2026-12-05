import { useLiveQuery } from 'dexie-react-hooks';
import { Ellipsis, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ButtonStyle } from '../store/button-style';
import { db, type ItemState } from '../store/db';
import type { Glyph as GlyphValue } from '../store/glyph';
import { moveState } from '../store/items';
import {
  BUILTIN_TABS,
  deleteTab,
  MAX_TAB_LABEL,
  MAX_TABS,
  newTab,
  pageTabs,
  type TabDef,
  type TabSettings,
  tabGlyph,
  tabLabel,
  targetTabs,
} from '../store/tabs';
import { Glyph } from './Glyph';
import { GlyphPicker } from './GlyphPicker';
import { IconButton } from './ItemCard';
import { btn, btnDanger, card, field } from './kit';
import { OrderList } from './OrderList';
import { shortLabel } from './short-label';
import { useSettings } from './useSettings';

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
        const s = shortLabel(tabLabel(tabs, id));
        return (
          <span key={id} title={s.title} className={SLOT}>
            <Glyph glyph={tabGlyph(tabs, id)} className="size-5" />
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

/**
 * One tab: its icon and name; a built-in tab's name resets to its own, and a tab of the user's
 * own can be deleted, its items moved to a tab they pick first.
 */
function TabRow(props: {
  tab: TabDef;
  /** Where a deleted tab's items can go. */
  targets: TabDef[];
  /** The ghost button's look, which the glyph shows in. */
  look: ButtonStyle;
  onRename(label: string): void;
  onGlyph(glyph: GlyphValue): void;
  onDelete?(to: ItemState): Promise<void>;
}) {
  const { tab } = props;
  const own = BUILTIN_TABS.find((b) => b.id === tab.id)?.label;
  const [deleting, setDeleting] = useState(false);
  const [to, setTo] = useState<ItemState>('ghost');
  const count = useLiveQuery(
    () => (deleting ? db.items.where('state').equals(tab.id).count() : 0),
    [deleting, tab.id],
  );
  return (
    <li className="flex flex-col gap-2">
      <span className="flex items-center gap-2">
        <GlyphPicker
          label={`${tab.label} glyph`}
          value={tab.glyph}
          look={props.look}
          allowButton
          colors
          onChange={props.onGlyph}
        />
        <input
          aria-label={`Name of ${own ?? tab.label}`}
          value={tab.label}
          maxLength={MAX_TAB_LABEL}
          onChange={(e) => props.onRename(e.target.value)}
          className={`${field} flex-1`}
        />
        {own && tab.label !== own && (
          <IconButton label={`Reset ${own}'s name`} onClick={() => props.onRename(own)}>
            <RotateCcw className="size-4" />
          </IconButton>
        )}
        {props.onDelete && (
          <IconButton label={`Delete ${tab.label}`} onClick={() => setDeleting(!deleting)}>
            <Trash2 className="size-4" />
          </IconButton>
        )}
      </span>
      {deleting && props.onDelete && (
        <fieldset
          aria-label={`Delete ${tab.label}`}
          className="ml-6 flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 p-2 text-sm dark:bg-rose-950/30"
        >
          <span>
            Move its {count ?? 0} {count === 1 ? 'post' : 'posts'} to
          </span>
          <select
            aria-label="Move its posts to"
            value={to}
            onChange={(e) => setTo(e.target.value as ItemState)}
            className={field}
          >
            {props.targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <button type="button" className={btnDanger} onClick={() => void props.onDelete?.(to)}>
            Delete tab
          </button>
          <button type="button" className={btn} onClick={() => setDeleting(false)}>
            Cancel
          </button>
        </fieldset>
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
  const custom = tabs.list.filter((t) => !t.builtin).length;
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
          The lists posts are kept in. Actions add to them (the “Add to a tab” step). Rename them,
          or make your own, then add them to an action and to the popup. Inbox is the first items of
          Later, so it has no name of its own.
        </p>
        <ul className="flex flex-col gap-2">
          <li className="flex items-center gap-2 text-sm text-zinc-500">
            <GlyphPicker
              label="Inbox glyph"
              value={tabs.inboxGlyph}
              look={settings.ui.buttonStyle}
              allowButton
              colors
              onChange={(inboxGlyph) => set({ inboxGlyph })}
            />
            <span className="px-2.5 py-1.5">Inbox</span>
          </li>
          {tabs.list.map((t) => (
            <TabRow
              key={t.id}
              tab={t}
              targets={targetTabs(tabs).filter((x) => x.id !== t.id)}
              look={settings.ui.buttonStyle}
              onRename={(label) =>
                set({ list: tabs.list.map((x) => (x.id === t.id ? { ...x, label } : x)) })
              }
              onGlyph={(glyph) =>
                set({ list: tabs.list.map((x) => (x.id === t.id ? { ...x, glyph } : x)) })
              }
              onDelete={
                t.builtin
                  ? undefined
                  : async (to) => {
                      await moveState(t.id, to);
                      await update(deleteTab(settings, t.id, to));
                    }
              }
            />
          ))}
        </ul>
        {custom < MAX_TABS && (
          <button type="button" className={`${btn} mt-3`} onClick={() => set(newTab(tabs).tabs)}>
            <Plus className="size-4" /> New tab
          </button>
        )}
      </section>
    </section>
  );
}
