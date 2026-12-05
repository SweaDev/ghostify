import { ChevronDown, Ellipsis } from 'lucide-react';
import { type ComponentType, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { Glyph as GlyphValue } from '../store/glyph';
import { Glyph } from './Glyph';
import { shortLabel } from './short-label';

export interface PopupTab<K extends string> {
  key: K;
  label: string;
  /** A list's glyph; the More slot has an icon instead. */
  glyph?: GlyphValue;
  Icon?: ComponentType<{ className?: string }>;
  count?: number;
}

/**
 * The popup's tabs: icon over label, with a count badge, underlined when active. With `more`, the
 * last slot is a menu of more lists; while one of them is shown, the slot shows it (its icon and
 * name). A name too long for a slot is cut, with the full name on hover.
 */
export function PopupTabs<K extends string>(props: {
  tabs: PopupTab<K>[];
  more: PopupTab<K>[];
  active: K;
  onChange(key: K): void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const picked = props.more.find((t) => t.key === props.active);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const choose = (key: K) => {
    setOpen(false);
    props.onChange(key);
  };
  // Arrow keys move between the tabs (the More slot included); Home and End jump.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      root.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus();
      return;
    }
    const tabs = [...(root.current?.querySelectorAll<HTMLElement>('[data-slot]') ?? [])];
    const i = tabs.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const to =
      e.key === 'ArrowRight'
        ? (i + 1) % tabs.length
        : e.key === 'ArrowLeft'
          ? (i - 1 + tabs.length) % tabs.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? tabs.length - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    tabs[to]?.focus();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: forwards arrow keys to its tabs
    <div
      ref={root}
      onKeyDown={onKey}
      className="relative flex border-zinc-100 border-b px-2 dark:border-zinc-800"
    >
      <div role="tablist" aria-label="Lists" className="contents">
        {props.tabs.map((t) => (
          <Slot key={t.key} tab={t} on={t.key === props.active} onClick={() => choose(t.key)} />
        ))}
      </div>
      {props.more.length > 0 && (
        <Slot
          tab={picked ?? { key: 'more' as K, label: 'More', Icon: Ellipsis }}
          on={!!picked}
          menu={open}
          onClick={() => setOpen(!open)}
        />
      )}
      {open && (
        <div
          role="menu"
          aria-label="More lists"
          className="absolute top-full right-2 z-20 mt-1 w-56 rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          {props.more.map((t) => (
            <button
              key={t.key}
              type="button"
              role="menuitemradio"
              aria-checked={t.key === props.active}
              onClick={() => choose(t.key)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm text-zinc-700 hover:bg-zinc-100 aria-checked:bg-ghost-50 aria-checked:text-ghost-700 dark:text-zinc-300 dark:aria-checked:bg-ghost-900/50 dark:aria-checked:text-ghost-200 dark:hover:bg-zinc-800"
            >
              <TabIcon tab={t} className="size-4 text-zinc-400" />
              <span className="min-w-0 flex-1 truncate" title={t.label}>
                {t.label}
              </span>
              {t.count !== undefined && (
                <span className="text-xs text-zinc-500 tabular-nums">{t.count}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TabIcon<K extends string>({ tab, className }: { tab: PopupTab<K>; className: string }) {
  if (tab.glyph) return <Glyph glyph={tab.glyph} className={className} />;
  return tab.Icon ? <tab.Icon className={className} /> : null;
}

/** One tab, or (with `menu` set) the More slot that opens the menu. */
function Slot<K extends string>(props: {
  tab: PopupTab<K>;
  on: boolean;
  menu?: boolean;
  onClick(): void;
}) {
  const { tab, on } = props;
  const isMenu = props.menu !== undefined;
  const name = shortLabel(tab.label);
  return (
    <button
      type="button"
      data-slot
      {...(isMenu
        ? { 'aria-haspopup': 'menu' as const, 'aria-expanded': props.menu }
        : { role: 'tab', 'aria-selected': on })}
      aria-label={isMenu ? `${tab.label}: more lists` : name.title}
      title={name.title}
      tabIndex={isMenu || on ? 0 : -1}
      onClick={props.onClick}
      className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 border-b-2 pt-2 pb-1.5 text-xs transition focus-visible:outline-2 focus-visible:outline-ghost-500 focus-visible:-outline-offset-2 ${
        on
          ? 'border-ghost-500 font-semibold text-ghost-700 dark:text-ghost-200'
          : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100'
      }`}
    >
      <span className="relative">
        <TabIcon tab={tab} className="size-5" />
        {tab.count !== undefined && (
          <span
            className={`-top-1.5 -right-3.5 absolute rounded-full px-1 text-[10px] leading-4 tabular-nums ${
              on
                ? 'bg-ghost-500 text-white'
                : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            {tab.count}
          </span>
        )}
      </span>
      <span className="flex max-w-full items-center gap-0.5 whitespace-nowrap">
        {name.text}
        {isMenu && <ChevronDown className="size-3" />}
      </span>
    </button>
  );
}
