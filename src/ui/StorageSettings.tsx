import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { readStorage, type StorageState } from '../store/persistence';
import { size } from './format';
import { btn, card } from './kit';
import { Note, type NoteText } from './Note';

/** Settings → General → Storage: the space Ghostify uses, and whether the browser keeps it. */
export function StorageSettings() {
  const [state, setState] = useState<StorageState>();
  const [note, setNote] = useState<NoteText>();
  useEffect(() => void readStorage().then(setState, () => {}), []);
  if (!state) return null;
  const keep = async () => {
    const ok = await navigator.storage.persist().catch(() => false);
    setState(await readStorage());
    setNote(
      ok
        ? { ok, text: 'Your browser keeps Ghostify’s data now.' }
        : {
            ok,
            text: 'Your browser said no. Your posts stay as they are; back them up now and then.',
          },
    );
  };
  return (
    <section aria-label="Storage" className={`${card} flex flex-col gap-3`}>
      <div>
        <h3 className="font-semibold text-lg">Storage</h3>
        <p className="text-sm text-zinc-500">
          {state.usage === undefined
            ? 'Your posts, settings and downloaded AI models are kept in this browser.'
            : `Your posts, settings and downloaded AI models use ${size(state.usage)} in this browser.`}
        </p>
      </div>
      {state.protected ? (
        <p className="flex items-center gap-2 text-emerald-700 text-sm dark:text-emerald-300">
          <ShieldCheck className="size-4 shrink-0" /> Protected: your browser won’t clear it when
          the disk is nearly full.
        </p>
      ) : (
        <>
          <p className="text-amber-700 text-sm dark:text-amber-300">
            Not protected: your browser may clear it when the disk is nearly full. That is rare.
          </p>
          <button type="button" className={`${btn} self-start`} onClick={() => void keep()}>
            Ask the browser to keep it
          </button>
        </>
      )}
      <Note note={note} />
    </section>
  );
}
