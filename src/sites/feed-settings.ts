import { feedKey } from '../store/feed-key';
import { updateSettings } from '../store/settings';
import { getSites } from './registry';

/**
 * Keeps what feeds have of their own (veil, button position and look, labels, tray) with them after
 * a change to the sites: the settings of feeds `renamed` on a site (old name → new one) move along,
 * and those of feeds that are gone are dropped.
 */
export async function syncFeedSettings(
  renamed: { siteId: string; names: Record<string, string> } = { siteId: '', names: {} },
): Promise<void> {
  const sites = await getSites();
  const moved = new Map(
    Object.entries(renamed.names).map(([from, to]) => [
      feedKey(renamed.siteId, from),
      feedKey(renamed.siteId, to),
    ]),
  );
  const feeds = new Set(
    sites.flatMap((s) =>
      s.profiles.flatMap((e) => e.profile.feeds.map((f) => feedKey(s.id, f.name ?? ''))),
    ),
  );
  const sync = <T>(map: Record<string, T>): Record<string, T> =>
    Object.fromEntries(
      Object.entries(map)
        .map(([key, v]) => [moved.get(key) ?? key, v] as const)
        .filter(([key]) => feeds.has(key)),
    );
  await updateSettings((settings) => {
    const { ui, actions } = settings;
    return {
      ...settings,
      ui: {
        ...ui,
        feedGhostButtons: sync(ui.feedGhostButtons),
        feedButtonStyles: sync(ui.feedButtonStyles),
        feedLabelStyles: sync(ui.feedLabelStyles),
        feedVeilStyles: sync(ui.feedVeilStyles),
      },
      actions: { ...actions, feedTrays: sync(actions.feedTrays) },
    };
  });
}
