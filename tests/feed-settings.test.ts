import { DEVTO_SITE } from '@/src/sites/defaults';
import { syncFeedSettings } from '@/src/sites/feed-settings';
import { saveSite, sitesItem } from '@/src/sites/registry';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/src/store/settings';
import type { VeilStyle } from '@/src/store/veil-style';

const own = (blur: number): VeilStyle => ({ ...DEFAULT_SETTINGS.ui.veilStyle, mode: 'deep', blur });
const setVeils = (feedVeilStyles: Record<string, VeilStyle>) =>
  saveSettings({ ...DEFAULT_SETTINGS, ui: { ...DEFAULT_SETTINGS.ui, feedVeilStyles } });
const veils = async () => (await getSettings()).ui.feedVeilStyles;

/** dev.to with its first page's feeds named so. */
const named = (...names: string[]) => {
  const site = structuredClone(DEVTO_SITE);
  site.profiles[0]?.profile.feeds.forEach((f, i) => {
    f.name = names[i];
  });
  return site;
};

describe('a feed’s own settings after a change to the sites', () => {
  beforeEach(() => sitesItem.setValue([DEVTO_SITE]));

  it('stay as they are while their feeds exist', async () => {
    const all = { 'devto|home-feed-1': own(1), 'devto|top-feed-1': own(2) };
    await setVeils(all);
    await syncFeedSettings();
    expect(await veils()).toEqual(all);
  });

  it('follow renamed feeds of their site, also when two swap names', async () => {
    await setVeils({ 'devto|home-feed-1': own(1), 'devto|home-feed-2': own(2) });
    await saveSite(named('Stories', 'home-feed-1'));
    await syncFeedSettings({
      siteId: 'devto',
      names: { 'home-feed-1': 'Stories', 'home-feed-2': 'home-feed-1' },
    });
    expect(await veils()).toEqual({ 'devto|Stories': own(1), 'devto|home-feed-1': own(2) });
  });

  it('covers position, look, labels and tray like the veil', async () => {
    const { ui, actions } = DEFAULT_SETTINGS;
    const both = <T>(v: T) => ({ 'devto|home-feed-1': v, 'devto|gone': v });
    await saveSettings({
      ...DEFAULT_SETTINGS,
      ui: {
        ...ui,
        feedGhostButtons: both(ui.ghostButton),
        feedButtonStyles: both(ui.buttonStyle),
        feedLabelStyles: both(ui.labelStyle),
      },
      actions: { ...actions, feedTrays: both(['later']) },
    });
    await saveSite(named('Stories', 'home-feed-2'));
    await syncFeedSettings({ siteId: 'devto', names: { 'home-feed-1': 'Stories' } });
    const s = await getSettings();
    expect(s.ui.feedGhostButtons).toEqual({ 'devto|Stories': ui.ghostButton });
    expect(s.ui.feedButtonStyles).toEqual({ 'devto|Stories': ui.buttonStyle });
    expect(s.ui.feedLabelStyles).toEqual({ 'devto|Stories': ui.labelStyle });
    expect(s.actions.feedTrays).toEqual({ 'devto|Stories': ['later'] });
  });

  it('go with their feed, page or site', async () => {
    await setVeils({
      'devto|home-feed-1': own(1),
      'devto|top-feed-1': own(2),
      'gone|home-feed-1': own(3),
    });
    await saveSite({ ...DEVTO_SITE, profiles: DEVTO_SITE.profiles.slice(1) });
    await syncFeedSettings();
    expect(await veils()).toEqual({ 'devto|top-feed-1': own(2) });
  });
});
