import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { veilVars } from '@/src/sites/highlight';
import { sitesItem } from '@/src/sites/registry';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/src/store/settings';
import { DEFAULT_VEIL_STYLE } from '@/src/store/veil-style';
import { AppearanceSettings } from '@/src/ui/AppearanceSettings';
import { VEIL_PRESETS } from '@/src/ui/veil-presets';

afterEach(cleanup);

const click = (el: Element) => act(async () => void fireEvent.click(el));
const veilOf = (page: string) =>
  screen
    .getByRole('figure', { name: `The veil on the ${page}` })
    .querySelector<HTMLElement>('.hl.ghost');

describe('veil style card', () => {
  it('previews the veil with its undo button, applies presets and fields, and resets', async () => {
    render(<AppearanceSettings />);
    const mist = await screen.findByRole('button', { name: 'Violet mist veil' });
    expect(mist.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('button', { name: 'Reset veil' })).toBeNull();
    for (const page of ['light page', 'dark page', 'photo']) {
      expect(veilOf(page)?.style.getPropertyValue('--gv-tint')).toBe(
        veilVars(DEFAULT_VEIL_STYLE)['--gv-tint'],
      );
      expect(screen.getByRole('figure', { name: `The veil on the ${page}` }).textContent).toContain(
        'Ghostified',
      );
    }

    await click(screen.getByRole('button', { name: 'Frosted glass veil' }));
    const frosted = VEIL_PRESETS.find((p) => p.key === 'frosted')?.look;
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.veilStyle).toEqual({ mode: 'veil', ...frosted }),
    );
    expect(veilOf('photo')?.style.getPropertyValue('--gv-border')).toBe('1px solid #ffffffb3');

    fireEvent.change(screen.getByLabelText('Tint colour'), { target: { value: '#ff0000' } });
    fireEvent.change(screen.getByLabelText('Tint opacity'), { target: { value: '50' } });
    fireEvent.change(screen.getByLabelText('Post blur'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Colour kept'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('Border line'), { target: { value: 'dotted' } });
    fireEvent.change(screen.getByLabelText('Border colour opacity'), { target: { value: '50' } });
    fireEvent.change(screen.getByLabelText('Line width'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Corners'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('Shadow strength'), { target: { value: 'strong' } });
    fireEvent.change(screen.getByLabelText('Shadow colour'), { target: { value: '#00ff00' } });
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.veilStyle).toEqual({
        mode: 'veil',
        color: '#ff0000',
        opacity: 50,
        blur: 0,
        saturation: 100,
        border: '#ffffff80',
        borderWidth: 3,
        borderStyle: 'dotted',
        radius: 12,
        shadow: 'strong',
        shadowColor: '#00ff00',
      }),
    );
    expect(veilOf('light page')?.style.getPropertyValue('--gv-filter')).toBe('none');
    expect(
      screen.getByRole('button', { name: 'Frosted glass veil' }).getAttribute('aria-pressed'),
    ).toBe('false');

    await click(screen.getByRole('button', { name: 'Reset veil' }));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.veilStyle).toEqual(DEFAULT_VEIL_STYLE),
    );
  });

  it('keeps the mode when a preset changes the look', async () => {
    const veilStyle = { ...DEFAULT_VEIL_STYLE, mode: 'deep' as const };
    await saveSettings({ ...DEFAULT_SETTINGS, ui: { ...DEFAULT_SETTINGS.ui, veilStyle } });
    render(<AppearanceSettings />);
    await click(await screen.findByRole('button', { name: 'Frosted glass veil' }));
    await vi.waitFor(async () =>
      expect((await getSettings()).ui.veilStyle).toMatchObject({ mode: 'deep', color: '#ffffff' }),
    );
  });

  it('gives a site its own veil', async () => {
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
    // Locked while the site follows the global veil.
    expect(screen.getByLabelText('Tint opacity').closest('fieldset:disabled')).toBeTruthy();
    await click(screen.getByRole('switch', { name: 'Own veil on DEV' }));
    await click(screen.getByRole('button', { name: 'Dim veil' }));
    await vi.waitFor(async () => {
      const { ui } = await getSettings();
      expect(ui.siteVeilStyles.devto).toMatchObject({ color: '#000000', opacity: 45 });
      expect(ui.veilStyle).toEqual(DEFAULT_VEIL_STYLE);
    });
    expect(screen.getByRole('option', { name: 'DEV (own veil)' })).toBeTruthy();
    await click(screen.getByRole('switch', { name: 'Own veil on DEV' }));
    await vi.waitFor(async () => expect((await getSettings()).ui.siteVeilStyles).toEqual({}));
  });
});
