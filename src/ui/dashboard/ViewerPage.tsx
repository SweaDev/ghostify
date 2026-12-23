import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { sendMessage } from '../../messaging';
import { db } from '../../store/db';
import { currentKey } from '../../store/id-format';
import { errorText } from '../../util';
import { GhostIcon } from '../GhostIcon';
import { ItemDetail, type ViewerTab } from '../ItemDetail';
import { useToast } from '../Toast';
import { useSettings } from '../useSettings';

/** Regenerates an item's summary; a failure (no model, model not downloaded) is shown. */
export const regenerate = (key: string, show: (message: string) => void) =>
  sendMessage('enrich', { key }).catch((e: unknown) =>
    show(`Couldn't regenerate: ${errorText(e)}`),
  );

/** One item's viewer as a whole page (`dashboard.html#item=<key>`). */
export function ViewerPage(props: { itemKey: string; tab?: ViewerTab; onBack(): void }) {
  const item = useLiveQuery(
    // An address from before the library was upgraded still opens its post.
    async () => db.items.get(await currentKey(props.itemKey)),
    [props.itemKey],
    null,
  );
  const [settings] = useSettings();
  const toast = useToast();
  useEffect(() => {
    if (item) document.title = `${item.title} · Ghostify`;
  }, [item]);
  if (item === null) return null;
  if (!item)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-zinc-500">
        <GhostIcon className="size-12 opacity-60 grayscale" />
        This ghost is gone (it was unghostified).
        <button type="button" className="text-ghost-600 hover:underline" onClick={props.onBack}>
          Back to Ghostify
        </button>
      </div>
    );
  return (
    <>
      <ItemDetail
        page
        item={item}
        initialTab={props.tab}
        aiEnabled={settings?.ai.enabled}
        onClose={props.onBack}
        onRegenerate={
          settings?.ai.enabled ? () => void regenerate(item.key, toast.show) : undefined
        }
      />
      {toast.view}
    </>
  );
}
