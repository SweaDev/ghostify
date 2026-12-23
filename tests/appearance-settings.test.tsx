import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { DEVTO_SITE } from '@/src/sites/defaults';
import { sitesItem } from '@/src/sites/registry';
import { DEFAULT_BUTTON_STYLE } from '@/src/store/button-style';
import { ART_IDS, art, EMOJI_GHOST } from '@/src/store/glyph';
import { DEFAULT_LABEL_STYLE } from '@/src/store/label-style';
import {
  DEFAULT_SETTINGS,
  getSettings,
  placementFor,
  saveSettings,
  withDefaults,
} from '@/src/store/settings';
import { DEFAULT_VEIL_STYLE } from '@/src/store/veil-style';
import { AppearanceSettings } from '@/src/ui/AppearanceSettings';
import { GeneralSettings } from '@/src/ui/GeneralSettings';

afterEach(cleanup);

describe('appearance settings', () => {
  it('fills missing ghost button fields with defaults', () => {
    const s = withDefaults({
      ui: { theme: 'dark', ghostButton: { corner: 'bottom-left' } } as never,
    });
    expect(s.ui).toEqual({
      theme: 'dark',
      ghostButton: { ...DEFAULT_SETTINGS.ui.ghostButton, corner: 'bottom-left' },
      siteGhostButtons: {},
      feedGhostButtons: {},
      buttonStyle: DEFAULT_SETTINGS.ui.buttonStyle,
      siteButtonStyles: {},
      feedButtonStyles: {},
      labelStyle: DEFAULT_LABEL_STYLE,
      siteLabelStyles: {},
      feedLabelStyles: {},
      veilStyle: DEFAULT_VEIL_STYLE,
      siteVeilStyles: {},
      feedVeilStyles: {},
      sort: DEFAULT_SETTINGS.ui.sort,
      semantic: false,
    });
  });

  it('keeps the offline copy default off unless set, also for older settings', () => {
    expect(withDefaults({}).page).toEqual({ captureOffline: false });
    expect(withDefaults({ page: { captureOffline: true } }).page.captureOffline).toBe(true);
  });

  it('uses a site override over the global placement', () => {
    const own = { corner: 'bottom-left', vertical: 4, horizontal: 12 } as const;
    const s = withDefaults({ ui: { siteGhostButtons: { devto: own } } as never });
    expect(placementFor(s, 'devto')).toEqual(own);
    expect(placementFor(s, 'other')).toEqual(DEFAULT_SETTINGS.ui.ghostButton);
    expect(placementFor(s)).toEqual(DEFAULT_SETTINGS.ui.ghostButton);
  });

  it('gives a site its own placement and removes it again', async () => {
    await sitesItem.setValue([
      {
        id: 'devto',
        hostname: 'dev.to',
        label: 'DEV',
        enabled: true,
        builtin: false,
        profiles: [],
        rules: [],
      },
    ]);
    render(<AppearanceSettings />);
    const scope = await screen.findByLabelText('Applies to');
    await vi.waitFor(() => expect(screen.getByRole('option', { name: 'DEV' })).toBeTruthy());
    fireEvent.change(scope, { target: { value: 'devto' } });
    const own = screen.getByRole('switch', { name: 'Own position on DEV' });
    // The editor is locked while the site follows the global placement.
    const editor = () => screen.getByLabelText('From top').closest('fieldset');
    expect(editor()?.disabled).toBe(true);
    await act(async () => void fireEvent.click(own));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.siteGhostButtons.devto).toEqual(
        DEFAULT_SETTINGS.ui.ghostButton,
      ),
    );
    expect(editor()?.disabled).toBe(false);
    await act(async () => void fireEvent.click(screen.getByLabelText('Bottom left')));
    await vi.waitFor(async () => {
      const { ui } = await getSettings();
      expect(ui.siteGhostButtons.devto?.corner).toBe('bottom-left');
      expect(ui.ghostButton).toEqual(DEFAULT_SETTINGS.ui.ghostButton);
    });
    expect(screen.getByRole('option', { name: 'DEV (own position)' })).toBeTruthy();
    await act(async () => void fireEvent.click(own));
    await vi.waitFor(async () => expect((await getSettings()).ui.siteGhostButtons).toEqual({}));
  });

  it('saves the corner and margins, clamped, and resets them', async () => {
    render(<AppearanceSettings />);
    const corner = await screen.findByLabelText('Bottom left');
    await act(async () => void fireEvent.click(corner));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.ghostButton.corner).toBe('bottom-left'),
    );
    // Labels follow the corner.
    fireEvent.change(screen.getByLabelText('From bottom'), { target: { value: '24' } });
    fireEvent.change(screen.getByLabelText('From left'), { target: { value: '999' } });
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.ghostButton).toEqual({
        corner: 'bottom-left',
        vertical: 24,
        horizontal: 200,
      }),
    );
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /reset/i })));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.ghostButton).toEqual(DEFAULT_SETTINGS.ui.ghostButton),
    );
    expect(screen.queryByRole('button', { name: /reset/i })).toBeNull();
  });

  it('previews the button on a light page, a dark page and a photo', async () => {
    render(<AppearanceSettings />);
    for (const name of ['Light page', 'Dark page', 'Photo']) {
      const fig = await screen.findByRole('figure', { name });
      expect(fig.querySelector('.gb svg .g-body')).toBeTruthy();
    }
  });

  it('applies a preset, tweaks it and resets the look', async () => {
    render(<AppearanceSettings />);
    const midnight = await screen.findByRole('button', { name: 'Midnight' });
    expect(screen.getByRole('button', { name: 'Classic' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    await act(async () => void fireEvent.click(midnight));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.buttonStyle).toMatchObject({
        fill: '#1e1b4b',
        radius: 30,
        size: DEFAULT_BUTTON_STYLE.size,
      }),
    );
    await vi.waitFor(() => expect(midnight.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: '48' } });
    fireEvent.change(screen.getByLabelText('Resting opacity'), { target: { value: '60' } });
    fireEvent.change(screen.getByLabelText('Outer shadow opacity'), { target: { value: '0' } });
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.buttonStyle).toMatchObject({
        size: 48,
        opacity: 0.6,
        outer: { color: '#00000000' },
      }),
    );
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /reset/i })));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.buttonStyle).toEqual(DEFAULT_BUTTON_STYLE),
    );
  });

  it('picks a drawn glyph for the ghost button, with no ghost button option or colors', async () => {
    render(<AppearanceSettings />);
    const trigger = await screen.findByLabelText('Ghost button glyph: Ghost');
    await act(async () => void fireEvent.click(trigger));
    const dialog = screen.getByRole('dialog', { name: 'Ghost button glyph' });
    expect(within(dialog).getAllByRole('button', { pressed: false })).toHaveLength(
      ART_IDS.length - 1,
    );
    expect(within(dialog).queryByRole('button', { name: 'Same as ghost button' })).toBeNull();
    expect(within(dialog).queryByLabelText('Glyph color')).toBeNull();
    await act(
      async () => void fireEvent.click(within(dialog).getByRole('button', { name: 'Eye' })),
    );
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.buttonStyle.glyph).toEqual(art('eye')),
    );
  });

  it('picks the 👻 emoji glyph, which has no face color', async () => {
    render(<AppearanceSettings />);
    const trigger = await screen.findByLabelText('Ghost button glyph: Ghost');
    await act(async () => void fireEvent.click(trigger));
    await act(async () => void fireEvent.click(screen.getByRole('tab', { name: 'Unicode' })));
    fireEvent.change(screen.getByLabelText('Search glyphs'), { target: { value: 'ghost' } });
    const ghost = await screen.findByRole('button', { name: 'ghost' });
    await act(async () => void fireEvent.click(ghost));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.buttonStyle.glyph).toEqual(EMOJI_GHOST),
    );
    const fig = await screen.findByRole('figure', { name: 'Light page' });
    await vi.waitFor(() => expect(fig.querySelector('.gb svg text')?.textContent).toBe('👻'));
    expect((screen.getByLabelText('Face') as HTMLInputElement).disabled).toBe(true);
  });

  it('picks animations and the item mist, and previews them', async () => {
    render(<AppearanceSettings />);
    const hover = await screen.findByLabelText('Hover animation');
    expect((hover as HTMLSelectElement).value).toBe('none');
    fireEvent.change(hover, { target: { value: 'pulse' } });
    fireEvent.change(screen.getByLabelText('Click animation'), { target: { value: 'squash' } });
    await act(async () => void fireEvent.click(screen.getByRole('switch', { name: 'Item mist' })));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.buttonStyle).toMatchObject({
        hover: 'pulse',
        click: 'squash',
        aura: false,
      }),
    );
    const play = screen.getByRole('button', { name: 'Play on the photo' });
    const live = () => play.querySelector('.gb') as Element;
    await vi.waitFor(() => expect(live().classList.contains('hv-pulse')).toBe(true));
    fireEvent.click(play);
    expect(live().classList.contains('out')).toBe(true);
    expect(live().classList.contains('ck-squash')).toBe(true);
  });

  it('gives a site its own look', async () => {
    await sitesItem.setValue([
      {
        id: 'devto',
        hostname: 'dev.to',
        label: 'DEV',
        enabled: true,
        builtin: false,
        profiles: [],
        rules: [],
      },
    ]);
    render(<AppearanceSettings />);
    const scope = await screen.findByLabelText('Applies to');
    await vi.waitFor(() => expect(screen.getByRole('option', { name: 'DEV' })).toBeTruthy());
    fireEvent.change(scope, { target: { value: 'devto' } });
    await act(
      async () => void fireEvent.click(screen.getByRole('switch', { name: 'Own look on DEV' })),
    );
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Neon' })));
    await vi.waitFor(async () => {
      const { ui } = await getSettings();
      expect(ui.siteButtonStyles.devto?.fill).toBe('#ff2bd6');
      expect(ui.buttonStyle).toEqual(DEFAULT_BUTTON_STYLE);
    });
    expect(screen.getByRole('option', { name: 'DEV (own look)' })).toBeTruthy();
  });

  it('styles labels from a preset and its fields, previews them, and resets them', async () => {
    render(<AppearanceSettings />);
    const midnight = await screen.findByRole('button', { name: 'Midnight ring labels' });
    expect(midnight.getAttribute('aria-pressed')).toBe('true');
    for (const page of ['light page', 'dark page', 'photo'])
      expect(screen.getByRole('figure', { name: `Labels on the ${page}` }).textContent).toContain(
        'Bookmark only',
      );
    await act(
      async () =>
        void fireEvent.click(screen.getByRole('button', { name: 'High contrast labels' })),
    );
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.labelStyle).toMatchObject({
        background: '#000000',
        outlineWidth: 2,
        shadow: 'strong',
      }),
    );
    fireEvent.change(screen.getByLabelText('Text size'), { target: { value: '14' } });
    fireEvent.change(screen.getByLabelText('Text weight'), { target: { value: '800' } });
    fireEvent.change(screen.getByLabelText('Outline width'), { target: { value: '3.5' } });
    fireEvent.change(screen.getByLabelText('Shadow'), { target: { value: 'none' } });
    fireEvent.change(screen.getByLabelText('Side'), { target: { value: 'below' } });
    fireEvent.change(screen.getByLabelText('Distance'), { target: { value: '9' } });
    await act(
      async () => void fireEvent.click(screen.getByRole('switch', { name: 'Flip at the edge' })),
    );
    await act(
      async () => void fireEvent.click(screen.getByRole('switch', { name: 'Frosted backdrop' })),
    );
    await act(
      async () => void fireEvent.click(screen.getByRole('switch', { name: 'Show labels' })),
    );
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.labelStyle).toMatchObject({
        size: 14,
        weight: 800,
        outlineWidth: 3.5,
        shadow: 'none',
        blur: true,
        show: false,
        position: 'below',
        gap: 9,
        flip: false,
      }),
    );
    await act(
      async () => void fireEvent.click(screen.getByRole('button', { name: 'Reset labels' })),
    );
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.labelStyle).toEqual(DEFAULT_LABEL_STYLE),
    );
  });

  it('gives a site its own labels', async () => {
    await sitesItem.setValue([
      {
        id: 'devto',
        hostname: 'dev.to',
        label: 'DEV',
        enabled: true,
        builtin: false,
        profiles: [],
        rules: [],
      },
    ]);
    render(<AppearanceSettings />);
    const scope = await screen.findByLabelText('Applies to');
    await vi.waitFor(() => expect(screen.getByRole('option', { name: 'DEV' })).toBeTruthy());
    fireEvent.change(scope, { target: { value: 'devto' } });
    await act(
      async () => void fireEvent.click(screen.getByRole('switch', { name: 'Own labels on DEV' })),
    );
    await act(
      async () => void fireEvent.click(screen.getByRole('button', { name: 'Light glass labels' })),
    );
    await vi.waitFor(async () => {
      const { ui } = await getSettings();
      expect(ui.siteLabelStyles.devto).toMatchObject({ color: '#1e1b4b', blur: true });
      expect(ui.labelStyle).toEqual(DEFAULT_LABEL_STYLE);
    });
    expect(screen.getByRole('option', { name: 'DEV (own labels)' })).toBeTruthy();
    await act(
      async () => void fireEvent.click(screen.getByRole('switch', { name: 'Own labels on DEV' })),
    );
    await vi.waitFor(async () => expect((await getSettings()).ui.siteLabelStyles).toEqual({}));
  });

  it('keeps the button placement when the theme changes', async () => {
    render(<AppearanceSettings />);
    const corner = await screen.findByLabelText('Top left');
    await act(async () => void fireEvent.click(corner));
    fireEvent.change(screen.getByRole('combobox', { name: /theme/i }), {
      target: { value: 'dark' },
    });
    await vi.waitFor(async () =>
      expect((await getSettings()).ui).toMatchObject({
        theme: 'dark',
        ghostButton: { corner: 'top-left' },
      }),
    );
  });
});

describe('about', () => {
  it('shows the version, author and repository', () => {
    vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '9.8.7' } as never);
    render(<GeneralSettings />);
    expect(screen.getByText('Version 9.8.7')).toBeTruthy();
    expect(screen.getByText('Fayaz Ahmed')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'github.com/SweaDev/ghostify' }).getAttribute('href'),
    ).toBe('https://github.com/SweaDev/ghostify');
  });
});

describe('saving the open page', () => {
  it('turns the offline copy default on and off', async () => {
    render(<GeneralSettings />);
    const toggle = await screen.findByRole('switch', { name: 'Offline copy by default' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(toggle);
    await vi.waitFor(async () => expect((await getSettings()).page.captureOffline).toBe(true));
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(toggle);
    await vi.waitFor(async () => expect((await getSettings()).page.captureOffline).toBe(false));
  });
});

describe('a feed’s own position, look and labels', () => {
  it('start from its site’s, change alone, show in the pickers and go back', async () => {
    await sitesItem.setValue([DEVTO_SITE]);
    const { ui } = DEFAULT_SETTINGS;
    const site = { ...ui.ghostButton, vertical: 21 };
    await saveSettings({
      ...DEFAULT_SETTINGS,
      ui: { ...ui, siteGhostButtons: { devto: site } },
    });
    render(<AppearanceSettings />);
    const label = DEVTO_SITE.label;
    await screen.findByRole('option', { name: `${label} (own position)` });
    fireEvent.change(screen.getByLabelText('Applies to'), { target: { value: 'devto' } });
    fireEvent.change(screen.getByLabelText('Feed'), { target: { value: 'home-feed-1' } });
    for (const noun of ['position', 'look', 'labels', 'veil'])
      expect(screen.getByText(`Uses the ${noun} of ${label}`)).toBeTruthy();
    const top = () => screen.getByLabelText<HTMLInputElement>('From top');
    expect(top().value).toBe('21');
    expect(top().closest('fieldset:disabled')).toBeTruthy();

    for (const noun of ['position', 'look', 'labels'])
      await act(async () => {
        fireEvent.click(screen.getByRole('switch', { name: `Own ${noun} for home-feed-1` }));
      });
    await act(async () => {
      fireEvent.click(screen.getByRole('radio', { name: 'Bottom left' }));
    });
    await vi.waitFor(async () => {
      const s = (await getSettings()).ui;
      const key = 'devto|home-feed-1';
      expect(s.feedGhostButtons).toEqual({ [key]: { ...site, corner: 'bottom-left' } });
      expect(s.feedButtonStyles).toEqual({ [key]: ui.buttonStyle });
      expect(s.feedLabelStyles).toEqual({ [key]: ui.labelStyle });
      expect(s.siteGhostButtons).toEqual({ devto: site });
      expect(s.feedVeilStyles).toEqual({});
    });
    screen.getByRole('option', { name: 'home-feed-1 · / (own position, look and labels)' });
    screen.getByRole('option', { name: `${label} (own position and feed settings)` });

    // Another feed, and another site picked later, start from their own scope.
    fireEvent.change(screen.getByLabelText('Feed'), { target: { value: 'latest-feed-1' } });
    expect(top().value).toBe('21');
    fireEvent.change(screen.getByLabelText('Applies to'), { target: { value: '' } });
    expect(screen.queryByLabelText('Feed')).toBeNull();
    expect(top().value).toBe('8');
    fireEvent.change(screen.getByLabelText('Applies to'), { target: { value: 'devto' } });
    expect(screen.getByLabelText<HTMLSelectElement>('Feed').value).toBe('');

    fireEvent.change(screen.getByLabelText('Feed'), { target: { value: 'home-feed-1' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('switch', { name: 'Own position for home-feed-1' }));
    });
    await vi.waitFor(async () => expect((await getSettings()).ui.feedGhostButtons).toEqual({}));
    expect(top().value).toBe('21');
  });
});
