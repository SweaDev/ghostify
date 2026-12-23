import { Palette, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { factoryReset, type ResetScope } from '../store/reset';
import { btnDanger, card } from './kit';
import { Note, type NoteText } from './Note';

const danger = `${btnDanger} border border-rose-200 dark:border-rose-900`;

const OPTIONS: { scope: ResetScope; label: string; icon: typeof Trash2; confirm: string }[] = [
  {
    scope: 'preferences',
    label: 'Reset preferences',
    icon: Palette,
    confirm:
      'Reset your preferences (looks, which buttons and tabs show and in what order, their names and glyphs) to how they were installed? Sites, AI settings, API keys, items and your own actions and tabs stay. A snapshot in Backups can undo it.',
  },
  {
    scope: 'settings',
    label: 'Reset settings',
    icon: RotateCcw,
    confirm:
      'Reset your sites, settings, preferences and API keys to how they were installed? Ghostified items and AI data stay; items in tabs of your own move to Ghostified. A snapshot in Backups can undo it (API keys aside).',
  },
  {
    scope: 'all',
    label: 'Reset settings and data',
    icon: Trash2,
    confirm:
      'Reset Ghostify to how it was installed? Your sites, settings, preferences and API keys are reset, and every Ghostified item, AI summary, read page, sample and thumbnail is deleted. A snapshot in Backups can undo it (API keys aside).',
  },
];

/** Settings → General → Factory reset: preferences, settings, or settings and data. */
export function ResetSettings() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<NoteText>();

  const reset = async (scope: ResetScope, text: string) => {
    if (!confirm(text)) return;
    setBusy(true);
    try {
      await factoryReset(scope);
      setNote({ ok: true, text: 'Ghostify is reset. Its snapshot is in Backups.' });
    } catch (e) {
      setNote({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div>
        <h3 className="font-semibold text-lg">Factory reset</h3>
        <p className="text-sm text-zinc-500">
          Put Ghostify back to how it was installed: just your preferences (what you see), your
          sites, settings, preferences and API keys, or those and all your data. Snapshots and
          downloaded AI models stay, and Ghostify takes a snapshot first, so you can undo it.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map(({ scope, label, icon: Icon, confirm: text }) => (
          <button
            key={scope}
            type="button"
            className={danger}
            disabled={busy}
            onClick={() => void reset(scope, text)}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      <Note note={note} />
    </section>
  );
}
