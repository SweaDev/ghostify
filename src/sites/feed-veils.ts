import { feedVeilKey, getSettings, saveSettings } from '../store/settings';
import { getSites } from './registry';

/**
 * Keeps the feeds' own veils with their feeds after a change to the sites: those of feeds `renamed`
 * on a site (old name → new one) move along, and those of feeds that are gone are dropped.
 */
export async function syncFeedVeils(
  renamed: { siteId: string; names: Record<string, string> } = { siteId: '', names: {} },
): Promise<void> {
  const [sites, settings] = await Promise.all([getSites(), getSettings()]);
  const styles = settings.ui.feedVeilStyles;
  if (!Object.keys(styles).length) return;
  const moved = new Map(
    Object.entries(renamed.names).map(([from, to]) => [
      feedVeilKey(renamed.siteId, from),
      feedVeilKey(renamed.siteId, to),
    ]),
  );
  const feeds = new Set(
    sites.flatMap((s) =>
      s.profiles.flatMap((e) => e.profile.feeds.map((f) => feedVeilKey(s.id, f.name ?? ''))),
    ),
  );
  const next = Object.fromEntries(
    Object.entries(styles)
      .map(([key, style]) => [moved.get(key) ?? key, style] as const)
      .filter(([key]) => feeds.has(key)),
  );
  if (JSON.stringify(next) === JSON.stringify(styles)) return;
  await saveSettings({ ...settings, ui: { ...settings.ui, feedVeilStyles: next } });
}
