import { useEffect, useMemo, useState } from 'react';
import { sendMessage } from '../../messaging';
import type { GhostItem, ItemState } from '../../store/db';
import type { Settings } from '../../store/settings';
import { errorText } from '../../util';
import type { Filters } from '../FilterBar';
import { sortItems } from '../sort';
import { useItems } from '../useItems';

/** The search and filters of the Ghostify page, and the items of `state` they leave, in order. */
export function useFeedItems(
  state: ItemState,
  settings: Settings | undefined,
  saveSettings: (s: Settings) => void,
  onError: (message: string) => void,
) {
  const [search, setSearch] = useState<Filters>({ text: '', host: '' });
  // The semantic toggle is saved in settings so the page reopens with it.
  const filters: Filters = { ...search, semantic: settings?.ui.semantic };
  const setFilters = ({ semantic, ...f }: Filters) => {
    setSearch(f);
    if (settings && !!semantic !== settings.ui.semantic)
      saveSettings({ ...settings, ui: { ...settings.ui, semantic: !!semantic } });
  };
  const toggleTag = (tag: string) =>
    setSearch((f) => ({ ...f, tag: f.tag === tag ? undefined : tag }));

  const keywordItems = useItems({
    state,
    text: filters.semantic ? undefined : filters.text,
    host: filters.host || undefined,
    tag: filters.tag,
    kind: filters.kind,
  });
  const semanticOn = !!(settings?.ai.enabled && filters.semantic && filters.text.trim());
  const [semantic, setSemantic] = useState<{ items: GhostItem[]; fallback: boolean }>();
  useEffect(() => {
    if (!semanticOn) return setSemantic(undefined);
    let live = true;
    const q = { state, host: filters.host || undefined, tag: filters.tag, kind: filters.kind };
    void sendMessage('searchSemantic', { query: filters.text, filters: q }).then(
      (r) => {
        if (live) setSemantic(r);
      },
      (e: unknown) => {
        // No results rather than a search that never ends, and say why.
        if (!live) return;
        setSemantic({ items: [], fallback: false });
        onError(`Semantic search failed: ${errorText(e)}`);
      },
    );
    return () => {
      live = false;
    };
  }, [semanticOn, filters.text, filters.host, filters.tag, filters.kind, state, onError]);

  const found = semanticOn ? semantic?.items : keywordItems;
  const ranked = semanticOn && !semantic?.fallback;
  const filtering = !!(filters.text || filters.host || filters.tag || filters.kind);
  // Later keeps its own order and Queued its days unless searched or filtered.
  const ordered = state === 'later' && !filtering;
  const byDay = state === 'queued' && !filtering;
  const sort = settings?.ui.sort;
  const items = useMemo(
    // Waits for settings, so a saved sort doesn't reorder the list after it shows.
    () =>
      ordered || byDay
        ? found
        : found && sort && sortItems(found, sort, { text: filters.text, ranked }),
    [found, sort, filters.text, ranked, ordered, byDay],
  );
  return {
    items,
    filters,
    setFilters,
    toggleTag,
    filtering,
    ordered,
    byDay,
    searching: semanticOn && !semantic,
    /** Semantic search wasn't possible, so these are keyword matches. */
    fallback: !!semantic?.fallback,
  };
}
