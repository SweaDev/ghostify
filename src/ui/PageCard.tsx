import { useLiveQuery } from 'dexie-react-hooks';
import { Check, ChevronDown, Ellipsis } from 'lucide-react';
import { type ReactNode, useCallback, useRef, useState } from 'react';
import { sendMessage } from '../messaging';
import { pageFor, type TopAction } from '../store/actions';
import { db, type GhostItem, type ItemState } from '../store/db';
import { restore, snapshot, unghost } from '../store/items';
import { DEFAULT_TABS, type TabSettings, tabLabel } from '../store/tabs';
import { ActionIcon, currentAction } from './ActionMenu';
import { GhostIcon } from './GhostIcon';
import { KIND_INFO } from './kinds';
import type { OpenPage } from './page-draft';
import { SnoozeMenu, SnoozePanel, snoozeTime } from './SnoozeMenu';
import { shortLabel } from './short-label';
import { shortWhen } from './snooze';
import type { useToast } from './Toast';
import { useCurrentPage } from './useCurrentPage';
import { useDismiss } from './useDismiss';
import { useSettings } from './useSettings';
import { useThumb } from './useThumb';

type Toast = ReturnType<typeof useToast>;

/** Buttons in the card's row; past them the last slot is More. */
const SLOTS = 4;

/** An action with a snooze step asks for the time. */
const snoozes = (a: TopAction) => a.steps.some((s) => s.atomic === 'snooze');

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
      actions={pageFor(settings.actions)}
      tabs={settings.tabs}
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

/**
 * The card for a read page: its thumbnail, title, kind and role, and the page actions: the first
 * three as buttons, the rest in More. The button of the action the page is in is filled, and
 * removes it; when that action isn't a button, More shows it.
 */
export function PageCardView(props: {
  page: OpenPage;
  item: GhostItem | undefined;
  favIconUrl?: string;
  captureOffline: boolean;
  actions: TopAction[];
  /** The lists' names. */
  tabs?: TabSettings;
  toast: Toast;
}) {
  const { page, item, actions, toast } = props;
  const listName = (s: ItemState) => tabLabel(props.tabs ?? DEFAULT_TABS, s);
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

  const current = item && currentAction(item, actions);
  const list = item ? listName(item.state) : '';
  const until = item?.state === 'snoozed' ? item.snoozeUntil : undefined;
  const where = until ? `Snoozed until ${snoozeTime.format(until)}` : `In ${list}`;
  const shown = actions.slice(0, actions.length < SLOTS ? actions.length : SLOTS - 1);
  const rest = actions.slice(shown.length).filter((a) => a.id !== current);
  const elsewhere = !!item && !shown.some((a) => a.id === current);
  const more = rest.length > 0 || elsewhere;

  const run = async (a: TopAction, snoozeUntil?: number) => {
    const before = item && (await snapshot(item.key));
    try {
      const r = await sendMessage('savePage', {
        draft: d,
        keys: page.keys,
        actionId: a.id,
        snoozeUntil,
        article: capture ? page.article() : undefined,
      });
      toast.show(
        r.item
          ? `${item ? 'Moved' : 'Saved'} to ${listName(r.item.state)}.`
          : `Removed from ${list}.`,
        { label: 'Undo', run: () => void (before ? restore(before) : unghost(r.key)) },
      );
    } catch (e) {
      toast.show(`Couldn't save this page: ${(e as Error).message}`);
    }
  };
  const remove = async () => {
    if (!item) return;
    const snap = await snapshot(item.key);
    await unghost(item.key);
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
      {(shown.length > 0 || more) && (
        <div
          className="mt-3 grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${shown.length + (more ? 1 : 0)}, minmax(0, 1fr))`,
          }}
        >
          {shown.map((a) => {
            const icon = <ActionIcon action={a} className="size-3.5 shrink-0" />;
            if (a.id === current)
              return (
                <ListButton
                  key={a.id}
                  pressed
                  title={`${where}. Remove?`}
                  onClick={() => void remove()}
                >
                  {icon}
                  <Name text={until ? shortWhen(until) : list} />
                </ListButton>
              );
            if (snoozes(a))
              return (
                <SnoozeMenu
                  key={a.id}
                  onSnooze={(t) => void run(a, t)}
                  trigger={(toggle, open) => (
                    <ListButton title={`${a.label} until…`} expanded={open} onClick={toggle}>
                      {icon}
                      <Name text={a.label} />
                      <ChevronDown className="-ml-0.5 size-3 shrink-0 opacity-60" />
                    </ListButton>
                  )}
                />
              );
            return (
              <ListButton key={a.id} title={a.label} onClick={() => void run(a)}>
                {icon}
                <Name text={a.label} />
              </ListButton>
            );
          })}
          {more && (
            <MoreMenu
              actions={rest}
              saved={
                elsewhere
                  ? { name: until ? shortWhen(until) : list, list, title: `${where}. More actions` }
                  : undefined
              }
              onRun={(a, t) => void run(a, t)}
              onRemove={() => void remove()}
            />
          )}
        </div>
      )}
    </section>
  );
}

/** A slot's name, cut to fit; the full name is the tooltip of a cut one. */
function Name({ text }: { text: string }) {
  const s = shortLabel(text);
  return (
    <span className="truncate tracking-tight" title={s.title}>
      {s.text}
    </span>
  );
}

/**
 * The card's last slot: the page actions past the first three, and, when the page is in a list
 * no button shows, that list (filled) with a way to remove it. Snooze actions ask for the time.
 */
function MoreMenu(props: {
  actions: TopAction[];
  saved?: { name: string; list: string; title: string };
  onRun(a: TopAction, snoozeUntil?: number): void;
  onRemove(): void;
}) {
  const [open, setOpen] = useState(false);
  const [snoozing, setSnoozing] = useState<TopAction>();
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    setSnoozing(undefined);
  }, []);
  useDismiss(ref, open, close);
  const done = (f: () => void) => () => {
    close();
    f();
  };
  const item =
    'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm text-zinc-700 hover:bg-ghost-50 dark:text-zinc-200 dark:hover:bg-ghost-900/40';
  return (
    <div ref={ref} className="relative">
      <ListButton
        title={props.saved?.title ?? 'More actions'}
        pressed={!!props.saved}
        expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {props.saved ? (
          <Name text={props.saved.name} />
        ) : (
          <>
            <Ellipsis className="size-3.5 shrink-0" />
            <span className="tracking-tight">More</span>
          </>
        )}
        <ChevronDown className="-ml-0.5 size-3 shrink-0 opacity-60" />
      </ListButton>
      {open && (
        <div
          role="menu"
          aria-label={snoozing ? `${snoozing.label} until` : 'More actions'}
          className="absolute right-0 z-20 mt-1 w-60 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
        >
          {snoozing ? (
            <SnoozePanel onPick={(t) => done(() => props.onRun(snoozing, t))()} />
          ) : (
            <>
              {props.saved && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={done(props.onRemove)}
                  className={item}
                >
                  <Check className="size-4 text-ghost-500" />
                  <span className="flex-1">Remove from {props.saved.list}</span>
                </button>
              )}
              {props.actions.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="menuitem"
                  onClick={snoozes(a) ? () => setSnoozing(a) : done(() => props.onRun(a))}
                  className={item}
                >
                  <ActionIcon action={a} className="size-4 text-zinc-400" />
                  <span className="flex-1 truncate">{a.label}</span>
                  {snoozes(a) && <ChevronDown className="-rotate-90 size-3.5 opacity-60" />}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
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
