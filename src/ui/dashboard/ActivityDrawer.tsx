import { Activity, X } from 'lucide-react';
import { useRef } from 'react';
import { AiActivity } from '../AiActivity';
import { useDialog } from '../layers';

/** The AI activity log beside the Ghostify page. */
export function ActivityDrawer(props: { onClose(): void }) {
  const ref = useRef<HTMLElement>(null);
  useDialog(ref, props.onClose);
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
