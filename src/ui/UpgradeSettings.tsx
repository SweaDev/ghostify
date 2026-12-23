import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowUpCircle, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sendMessage } from '../messaging';
import { UPGRADES, type Upgrade, type UpgradeStatus, upgradeStatus } from '../upgrades';
import { errorText } from '../util';
import { btnPrimary, card } from './kit';
import { Note, type NoteText } from './Note';

const STATE: Record<UpgradeStatus['state'], { label: string; tone: string }> = {
  available: {
    label: 'Available',
    tone: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  },
  done: {
    label: 'Done',
    tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  },
  'not-needed': {
    label: 'Not needed',
    tone: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
  },
};

/** One version's upgrade: what it changes, where it stands, and the button that runs it. */
function UpgradeRow({ upgrade, open }: { upgrade: Upgrade; open: boolean }) {
  const status = useLiveQuery(() => upgradeStatus(upgrade), [upgrade]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<NoteText>();
  const run = async () => {
    setBusy(true);
    setNote(undefined);
    try {
      const text = await sendMessage('runUpgrade', { version: upgrade.version });
      setNote({ ok: true, text: `${text} A snapshot from before is in Backups.` });
    } catch (e) {
      setNote({ ok: false, text: `Nothing was changed: ${errorText(e)}` });
    } finally {
      setBusy(false);
    }
  };
  return (
    <details
      open={open}
      className="group rounded-xl border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800"
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-ghost-500">
        <ChevronRight className="size-4 text-zinc-400 transition group-open:rotate-90" />
        <span className="font-medium">
          {upgrade.version}: {upgrade.title}
        </span>
        {status && (
          <span className={`ml-auto rounded-full px-2 py-0.5 text-xs ${STATE[status.state].tone}`}>
            {STATE[status.state].label}
            {status.state === 'done' && ` · ${new Date(status.at).toLocaleDateString()}`}
          </span>
        )}
      </summary>
      <div className="mt-3 flex flex-col gap-2 text-zinc-600 dark:text-zinc-300">
        {upgrade.about.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {status?.state === 'available' && (
          <>
            <p>
              Ghostify keeps working as it is until you upgrade. It takes a snapshot first, so you
              can go back.
            </p>
            <button
              type="button"
              className={`${btnPrimary} self-start`}
              disabled={busy}
              onClick={() => void run()}
            >
              <ArrowUpCircle className="size-4" /> {busy ? 'Upgrading…' : 'Upgrade'}
            </button>
          </>
        )}
        <Note note={note} />
      </div>
    </details>
  );
}

/** Settings → General → Upgrades: one per version that changes stored data, the latest open. */
export function UpgradeSettings({ focus }: { focus?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focus) ref.current?.scrollIntoView?.({ block: 'center' });
  }, [focus]);
  return (
    <section ref={ref} aria-label="Upgrades" className={`${card} flex flex-col gap-3`}>
      <div>
        <h3 className="font-semibold text-lg">Upgrades</h3>
        <p className="text-sm text-zinc-500">
          A new version can change how your saved posts are stored. You decide if and when to run
          each upgrade; none runs by itself.
        </p>
      </div>
      {UPGRADES.map((u, i) => (
        <UpgradeRow key={u.version} upgrade={u} open={i === 0} />
      ))}
    </section>
  );
}
