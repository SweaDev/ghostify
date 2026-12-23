import { useState } from 'react';
import { sendMessage } from '../../messaging';
import type { TopAction } from '../../store/actions';
import type { GhostItem } from '../../store/db';
import { restore, snapshot, unghost } from '../../store/items';
import type { useToast } from '../Toast';

/** The selected items among those `shown`, and what can be done with all of them at once. */
export function useSelection(shown: GhostItem[], toast: ReturnType<typeof useToast>) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const clear = () => setSelected(new Set());
  const select = (item: GhostItem, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(item.key);
      else next.delete(item.key);
      return next;
    });
  /** Items that left the list drop out. */
  const picked = shown.filter((i) => selected.has(i.key));
  const runAll = async (action: TopAction) => {
    const keys = picked.map((i) => i.key);
    clear();
    let failed = 0;
    for (const key of keys)
      await sendMessage('runAction', { key, actionId: action.id }).catch(() => failed++);
    toast.show(
      `${action.label}: ${keys.length - failed} done${failed ? `, ${failed} failed` : ''}`,
      {
        label: 'Undo',
        run: () => keys.forEach((key) => void sendMessage('undoAction', { key })),
      },
    );
  };
  const unghostAll = async () => {
    const snaps = (await Promise.all(picked.map((i) => snapshot(i.key)))).filter((x) => !!x);
    clear();
    for (const i of picked) await unghost(i.key);
    toast.show(`Unghostified ${snaps.length}. They show on the site again.`, {
      label: 'Undo',
      run: () => snaps.forEach((x) => void restore(x)),
    });
  };
  return {
    selected,
    select,
    selectAll: () => setSelected(new Set(shown.map((i) => i.key))),
    clear,
    count: picked.length,
    runAll,
    unghostAll,
  };
}
