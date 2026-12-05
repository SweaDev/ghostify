import { CalendarClock } from 'lucide-react';
import { type ReactNode, useCallback, useRef, useState } from 'react';
import { IconButton } from './ItemCard';
import { snoozePresets, toLocalInput } from './snooze';
import { useDismiss } from './useDismiss';

/** How a snooze time reads: "Tue 9:00 AM". */
export const snoozeTime = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

/** Snooze presets and a custom time, as menu items; `onPick` gets the chosen end. */
export function SnoozePanel({ onPick }: { onPick(until: number): void }) {
  const [custom, setCustom] = useState('');
  const now = new Date();
  return (
    <>
      {snoozePresets(now).map((p) => (
        <button
          key={p.label}
          type="button"
          role="menuitem"
          onClick={() => onPick(p.until.getTime())}
          className="flex w-full justify-between rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-ghost-50 dark:hover:bg-ghost-900/40"
        >
          <span>{p.label}</span>
          <span className="text-xs text-zinc-500">{snoozeTime.format(p.until)}</span>
        </button>
      ))}
      <form
        className="mt-1 flex gap-1 border-zinc-100 border-t px-1 pt-2 dark:border-zinc-800"
        onSubmit={(e) => {
          e.preventDefault();
          const t = new Date(custom).getTime();
          if (t > Date.now()) onPick(t);
        }}
      >
        <input
          type="datetime-local"
          aria-label="Snooze until"
          min={toLocalInput(now)}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          className="min-w-0 flex-1 rounded-md border border-zinc-200 bg-transparent px-1.5 py-1 text-xs dark:border-zinc-700"
        />
        <button
          type="submit"
          className="rounded-md bg-ghost-500 px-2 text-white text-xs hover:bg-ghost-600"
        >
          Set
        </button>
      </form>
    </>
  );
}

/** Snooze presets and a custom time; `trigger` replaces the default icon button that opens it. */
export function SnoozeMenu({
  onSnooze,
  trigger,
}: {
  onSnooze(until: number): void;
  trigger?(toggle: () => void, open: boolean): ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(
    ref,
    open,
    useCallback(() => setOpen(false), []),
  );

  const pick = (until: number) => {
    setOpen(false);
    onSnooze(until);
  };

  return (
    <div ref={ref} className="relative">
      {trigger ? (
        trigger(() => setOpen((o) => !o), open)
      ) : (
        <IconButton label="Snooze until…" onClick={() => setOpen((o) => !o)}>
          <CalendarClock className="size-4" />
        </IconButton>
      )}
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 w-60 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
        >
          <SnoozePanel onPick={pick} />
        </div>
      )}
    </div>
  );
}
