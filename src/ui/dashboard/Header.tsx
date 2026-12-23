import { Activity, Pause, Settings } from 'lucide-react';
import type { ReactNode } from 'react';
import { browser } from 'wxt/browser';
import { GhostMark } from '../GhostIcon';
import { useActiveCount, useAiPaused } from '../useAi';

function HeaderButton(props: {
  label: string;
  onClick(): void;
  pressed?: boolean;
  children: ReactNode;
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

/** The Ghostify page's bar: the name, the tabs (`children`), AI activity and Settings. */
export function Header(props: {
  children: ReactNode;
  ai: boolean;
  activity: boolean;
  onActivity(): void;
}) {
  return (
    <header className="sticky top-0 z-10 border-zinc-200/70 border-b bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <GhostMark className="size-8 drop-shadow-sm" />
          <h1 className="font-semibold text-xl tracking-tight">Ghostify</h1>
        </div>
        <nav className="order-last w-full sm:order-none sm:ml-auto sm:w-auto">{props.children}</nav>
        <div className="ml-auto flex items-center gap-1 sm:ml-0">
          {props.ai && <AiButton open={props.activity} onClick={props.onActivity} />}
          <HeaderButton label="Settings" onClick={() => void browser.runtime.openOptionsPage()}>
            <Settings className="size-5" />
          </HeaderButton>
        </div>
      </div>
    </header>
  );
}
