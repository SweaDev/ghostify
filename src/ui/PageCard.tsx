import { useLiveQuery } from 'dexie-react-hooks';
import { AlarmClock, Bookmark, Check, ChevronDown, Clock } from 'lucide-react';
import { type ComponentType, type ReactNode, useState } from 'react';
import { sendMessage } from '../messaging';
import { db, type GhostItem, type ItemState } from '../store/db';
import { restore, snapshot, unghost } from '../store/items';
import { GhostIcon } from './GhostIcon';
import { KIND_INFO } from './kinds';
import type { OpenPage } from './page-draft';
import { SnoozeMenu, snoozeTime } from './SnoozeMenu';
import { shortWhen } from './snooze';
import type { useToast } from './Toast';
import { useCurrentPage } from './useCurrentPage';
import { useSettings } from './useSettings';
import { useThumb } from './useThumb';

type Toast = ReturnType<typeof useToast>;

/** The card's lists: the button's label, and its list's name once the page is in it. */
const LISTS: {
  state: ItemState;
  label: string;
  list: string;
  Icon: ComponentType<{ className?: string }>;
}[] = [
  { state: 'bookmark', label: 'Bookmark', list: 'Bookmarked', Icon: Bookmark },
  { state: 'later', label: 'Later', list: 'Later', Icon: Clock },
  { state: 'snoozed', label: 'Snooze', list: 'Snoozed', Icon: AlarmClock },
  { state: 'ghost', label: 'Ghostify', list: 'Ghostified', Icon: GhostIcon },
];

const ROLE_CHIP = { item: 'feed item', feed: 'feed page', page: undefined } as const;

/** The active tab as a card that keeps it in a list; nothing for a tab that isn't a web page. */
export function PageCard({ toast }: { toast: Toast }) {
  const { page, item, favIconUrl } = useCurrentPage();
  const [settings] = useSettings();
  if (page === null) return null;
  if (!page || !settings) return <Skeleton />;
  return (
    <PageCardView
      page={page}
      item={item}
      favIconUrl={favIconUrl}
      captureOffline={settings.page.captureOffline}
      toast={toast}
    />
  );
}

function Skeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Reading this page"
      className="border-zinc-100 border-b px-4 py-3 dark:border-zinc-800"
    >
      <div className="flex gap-3">
        <div className="size-12 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
        <div className="flex-1 space-y-2 py-1">
          <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
          <div className="h-2.5 w-1/3 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
        </div>
      </div>
      <div className="mt-3 h-[34px] animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
    </section>
  );
}

/** The card for a read page: its thumbnail, title, kind and role, and the four list buttons. */
export function PageCardView(props: {
  page: OpenPage;
  item: GhostItem | undefined;
  favIconUrl?: string;
  captureOffline: boolean;
  toast: Toast;
}) {
  const { page, item, toast } = props;
  const [offline, setOffline] = useState<boolean>();
  const capture = offline ?? props.captureOffline;
  const d = page.draft;
  const thumb = useThumb({ key: item?.key ?? page.keys[0] ?? '', image: item?.image ?? d.image });
  const hasCopy = useLiveQuery(
    async () => !!item && !!(await db.contents.get(item.key)),
    [item?.key],
  );
  const kind = item?.kind ?? d.kind;
  const chip = ROLE_CHIP[page.role];

  const save = async (state: ItemState, list: string, snoozeUntil?: number) => {
    const before = item && (await snapshot(item.key));
    try {
      const saved = await sendMessage('savePage', {
        draft: d,
        keys: page.keys,
        state,
        snoozeUntil,
        article: capture ? page.article() : undefined,
      });
      toast.show(`${item ? 'Moved' : 'Saved'} to ${list}.`, {
        label: 'Undo',
        run: () => void (before ? restore(before) : unghost(saved.key)),
      });
    } catch (e) {
      toast.show(`Couldn't save this page: ${(e as Error).message}`);
    }
  };
  const remove = async (current: GhostItem, list: string) => {
    const snap = await snapshot(current.key);
    await unghost(current.key);
    if (snap) toast.show(`Removed from ${list}.`, { label: 'Undo', run: () => void restore(snap) });
  };

  return (
    <section
      aria-label="This page"
      className="border-zinc-100 border-b px-4 py-3 dark:border-zinc-800"
    >
      <div className="flex gap-3">
        <Thumb src={thumb ?? props.favIconUrl} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm" title={item?.title ?? d.title}>
            {item?.title ?? d.title}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="truncate">
              {d.host}
              {kind && ` · ${KIND_INFO[kind].label}`}
            </span>
            {chip && (
              <span className="shrink-0 rounded-full bg-ghost-50 px-1.5 py-px font-medium text-[10px] text-ghost-700 dark:bg-ghost-900/40 dark:text-ghost-300">
                {chip}
              </span>
            )}
            <span className="ml-auto shrink-0">
              {hasCopy ? (
                <span className="inline-flex items-center gap-1">
                  <Check className="size-3" /> Offline copy
                </span>
              ) : (
                <label
                  className="inline-flex cursor-pointer items-center gap-1"
                  title="Also keep the page's article to read offline"
                >
                  <input
                    type="checkbox"
                    checked={capture}
                    onChange={(e) => setOffline(e.target.checked)}
                    className="size-3.5 accent-ghost-500"
                  />
                  Offline copy
                </label>
              )}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {LISTS.map(({ state, label, list, Icon }) => {
          const current = item?.state === state ? item : undefined;
          const until =
            current?.state === 'snoozed' && current.snoozeUntil ? current.snoozeUntil : undefined;
          const text = current ? (until ? shortWhen(until) : list) : label;
          const icon = <Icon className="size-3.5 shrink-0" />;
          if (current)
            return (
              <ListButton
                key={state}
                pressed
                title={
                  until
                    ? `Snoozed until ${snoozeTime.format(until)}. Remove?`
                    : `In ${list}. Remove?`
                }
                onClick={() => void remove(current, list)}
              >
                {icon}
                <span className="truncate tracking-tight">{text}</span>
              </ListButton>
            );
          if (state === 'snoozed')
            return (
              <SnoozeMenu
                key={state}
                onSnooze={(t) => void save(state, list, t)}
                trigger={(toggle, open) => (
                  <ListButton title="Snooze until…" expanded={open} onClick={toggle}>
                    {icon}
                    <span className="truncate tracking-tight">{label}</span>
                    <ChevronDown className="-ml-0.5 size-3 shrink-0 opacity-60" />
                  </ListButton>
                )}
              />
            );
          return (
            <ListButton
              key={state}
              title={`${item ? 'Move' : 'Save'} to ${list}`}
              onClick={() => void save(state, list)}
            >
              {icon}
              <span className="truncate tracking-tight">{label}</span>
            </ListButton>
          );
        })}
      </div>
    </section>
  );
}

function Thumb({ src }: { src?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
      {src && !broken ? (
        <img src={src} alt="" className="size-full object-cover" onError={() => setBroken(true)} />
      ) : (
        <GhostIcon className="size-6 opacity-60" />
      )}
    </div>
  );
}

function ListButton(props: {
  title: string;
  pressed?: boolean;
  expanded?: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={props.title}
      aria-pressed={props.expanded === undefined ? !!props.pressed : undefined}
      aria-expanded={props.expanded}
      onClick={props.onClick}
      className={`flex h-[34px] w-full min-w-0 items-center justify-center gap-1 rounded-lg border px-0.5 font-medium text-[11px] transition focus-visible:outline-2 focus-visible:outline-ghost-500 ${
        props.pressed
          ? 'border-ghost-500 bg-ghost-500 text-white hover:bg-ghost-600'
          : 'border-zinc-200 text-zinc-700 hover:border-ghost-300 hover:bg-ghost-50 hover:text-ghost-700 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-ghost-700 dark:hover:bg-ghost-900/40 dark:hover:text-ghost-200'
      }`}
    >
      {props.children}
    </button>
  );
}
