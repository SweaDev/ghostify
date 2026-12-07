import { Check, ChevronDown, Eye, EyeOff, ScanEye } from 'lucide-react';
import {
  type ComponentType,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  getHiddenView,
  HIDDEN_VIEWS,
  type HiddenView,
  setHiddenView,
  watchHiddenView,
} from '../store/show-hidden';
import { useDismiss } from './useDismiss';

/** Each view's name, icon and what it does. */
export const HIDDEN_VIEW_INFO: Record<
  HiddenView,
  { label: string; hint: string; Icon: ComponentType<{ className?: string }> }
> = {
  hidden: { label: 'Hidden', hint: 'Kept off the page', Icon: EyeOff },
  blurred: { label: 'Blurred', hint: 'Blurred, labelled with their list', Icon: ScanEye },
  shown: {
    label: 'Showing hidden',
    hint: 'In full, with just an undo icon',
    Icon: Eye,
  },
};

/** The hidden view, live across every open popup and page. */
export function useHiddenView(): [HiddenView | undefined, (view: HiddenView) => void] {
  const [view, setView] = useState<HiddenView>();
  useEffect(() => {
    void getHiddenView().then(setView);
    return watchHiddenView(setView);
  }, []);
  return [view, (next) => void setHiddenView(next)];
}

/**
 * The popup's menu of hidden views: Hidden, Blurred or Showing hidden. Its button shows the view;
 * Blurred and Showing hidden fill it, so they're hard to forget.
 */
export function HiddenViewMenu() {
  const [view, set] = useHiddenView();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(root, open, close);

  // Opening focuses the current view.
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [open]);

  if (view === undefined) return null;
  const { label, Icon } = HIDDEN_VIEW_INFO[view];
  const trigger = () => root.current?.querySelector<HTMLElement>('[aria-haspopup]');

  const pick = (next: HiddenView) => {
    setOpen(false);
    set(next);
    trigger()?.focus();
  };
  // Arrow keys move between the views; Home and End jump; Escape goes back to the button.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      trigger()?.focus();
      return;
    }
    const items = [
      ...(root.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []),
    ];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const to =
      e.key === 'ArrowDown'
        ? (i + 1) % items.length
        : e.key === 'ArrowUp'
          ? (i - 1 + items.length) % items.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    items[to]?.focus();
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        title={`Hidden posts: ${label}`}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-medium text-xs transition focus-visible:outline-2 focus-visible:outline-ghost-500 focus-visible:outline-offset-2 ${
          view === 'hidden'
            ? 'border border-zinc-200 text-zinc-600 hover:bg-ghost-50 hover:text-ghost-700 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-ghost-900/40 dark:hover:text-ghost-200'
            : 'bg-ghost-500 text-white hover:bg-ghost-600'
        }`}
      >
        <Icon className="size-4" />
        <span>{label}</span>
        <ChevronDown className="size-3.5 opacity-80" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Hidden posts"
          onKeyDown={onKey}
          className="absolute right-0 z-20 mt-1 w-64 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
        >
          {HIDDEN_VIEWS.map((v) => {
            const info = HIDDEN_VIEW_INFO[v];
            return (
              <button
                key={v}
                type="button"
                role="menuitemradio"
                aria-checked={v === view}
                tabIndex={v === view ? 0 : -1}
                onClick={() => pick(v)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-ghost-500 aria-checked:bg-ghost-50 aria-checked:text-ghost-700 dark:text-zinc-300 dark:aria-checked:bg-ghost-900/50 dark:aria-checked:text-ghost-200 dark:hover:bg-zinc-800"
              >
                <info.Icon className="size-4 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-sm">{info.label}</span>
                  <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                    {info.hint}
                  </span>
                </span>
                {v === view && <Check className="size-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
