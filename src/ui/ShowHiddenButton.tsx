import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getShowHidden, setShowHidden, watchShowHidden } from '../store/show-hidden';
import { IconButton } from './ItemCard';

/** The show hidden switch, live across every open popup and page. */
export function useShowHidden(): [boolean | undefined, (on: boolean) => void] {
  const [on, setOn] = useState<boolean>();
  useEffect(() => {
    void getShowHidden().then(setOn);
    return watchShowHidden(setOn);
  }, []);
  return [on, (next) => void setShowHidden(next)];
}

/**
 * Off: a crossed-out eye. On: a filled "Showing hidden" button, so it's hard to forget. While on,
 * every page shows the items Ghostify hid under its veil.
 */
export function ShowHiddenButton() {
  const [on, set] = useShowHidden();
  if (on === undefined) return null;
  if (!on)
    return (
      <IconButton label="Show hidden posts" onClick={() => set(true)}>
        <EyeOff className="size-4" />
      </IconButton>
    );
  return (
    <button
      type="button"
      aria-pressed="true"
      title="Hide them again"
      onClick={() => set(false)}
      className="inline-flex items-center gap-1 rounded-lg bg-ghost-500 px-2 py-1.5 font-medium text-white text-xs transition hover:bg-ghost-600 focus-visible:outline-2 focus-visible:outline-ghost-500 focus-visible:outline-offset-2"
    >
      <Eye className="size-4" /> Showing hidden
    </button>
  );
}
