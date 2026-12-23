import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { glyphSvg } from '@/src/look/button-look';
import { DEVTO_SITE } from '@/src/sites/defaults';
import { sitesItem } from '@/src/sites/registry';
import { BUILTIN_ACTIONS } from '@/src/store/actions';
import { art, EMOJI_GHOST } from '@/src/store/glyph';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/src/store/settings';
import { newTab } from '@/src/store/tabs';
import { ActionsSettings } from '@/src/ui/ActionsSettings';

afterEach(cleanup);

const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const saved = async () => (await getSettings()).actions;
const card = (label: string) =>
  (screen.getAllByLabelText('Action label') as HTMLInputElement[])
    .find((i) => i.value === label)
    ?.closest('li') as HTMLElement;

describe('Settings → Actions', () => {
  it('lists the actions, renames one and turns it off', async () => {
    render(<ActionsSettings />);
    await screen.findByText('Actions');
    expect(
      (screen.getAllByLabelText('Action label') as HTMLInputElement[]).map((i) => i.value),
    ).toEqual(BUILTIN_ACTIONS.map((a) => a.label));
    fireEvent.change(within(card('Later')).getByLabelText('Action label'), {
      target: { value: 'Read later' },
    });
    await vi.waitFor(async () =>
      expect((await saved()).list.find((a) => a.id === 'later')?.label).toBe('Read later'),
    );
    await click(screen.getByRole('switch', { name: 'Read later on' }));
    await vi.waitFor(async () =>
      expect((await saved()).list.find((a) => a.id === 'later')?.enabled).toBe(false),
    );
    // Turned off: gone from the tray preview.
    expect(
      within(screen.getByRole('img', { name: 'Tray preview' })).queryByText('Read later'),
    ).toBeNull();
    await click(screen.getByLabelText('Reset Later to default'));
    await vi.waitFor(async () =>
      expect((await saved()).list.find((a) => a.id === 'later')).toEqual(BUILTIN_ACTIONS[4]),
    );
  });

  it('previews the tray with each action’s glyph in the look', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      ui: {
        ...DEFAULT_SETTINGS.ui,
        buttonStyle: { ...DEFAULT_SETTINGS.ui.buttonStyle, glyph: EMOJI_GHOST },
      },
    });
    render(<ActionsSettings />);
    const tray = await screen.findByRole('img', { name: 'Tray preview' });
    const html = (markup: string) => {
      const d = document.createElement('div');
      d.innerHTML = markup;
      return d.innerHTML;
    };
    // Queue, Bookmark, Ghostify (the look's glyph), Later, Snooze.
    expect([...tray.querySelectorAll('.gb')].map((b) => b.innerHTML)).toEqual(
      [art('queue'), art('bookmark'), EMOJI_GHOST, art('later'), art('snooze')].map((g) =>
        html(glyphSvg(g)),
      ),
    );
  });

  it('picks an action’s glyph and colors, and the tray preview follows', async () => {
    render(<ActionsSettings />);
    const trigger = await screen.findByLabelText('Later glyph: Clock');
    await click(trigger);
    await click(screen.getByRole('tab', { name: 'Unicode' }));
    fireEvent.change(screen.getByLabelText('Search glyphs'), {
      target: { value: 'hourglass done' },
    });
    const hourglass = await screen.findByRole('button', { name: 'hourglass done' });
    await click(hourglass);
    await vi.waitFor(async () =>
      expect((await saved()).list.find((a) => a.id === 'later')?.glyph).toEqual({
        kind: 'char',
        char: '⌛',
      }),
    );
    fireEvent.change(screen.getByLabelText('Glyph color'), { target: { value: '#ff0000' } });
    await vi.waitFor(async () =>
      expect((await saved()).list.find((a) => a.id === 'later')?.glyph).toEqual({
        kind: 'char',
        char: '⌛',
        color: '#ff0000',
      }),
    );
    const tray = screen.getByRole('img', { name: 'Tray preview' });
    await vi.waitFor(() => expect(tray.querySelectorAll('.gb text')[0]?.textContent).toBe('⌛'));
  });

  it('edits steps: options, background, order, removal and new steps', async () => {
    render(<ActionsSettings />);
    await screen.findByText('Actions');
    const snooze = card('Snooze');
    await click(within(snooze).getByRole('button', { name: 'Edit steps' }));
    fireEvent.change(within(snooze).getByLabelText('Snooze: Days'), { target: { value: '7' } });
    await vi.waitFor(async () =>
      expect((await saved()).list.find((a) => a.id === 'snooze')?.steps[1]).toEqual({
        atomic: 'snooze',
        params: { days: 7 },
        wait: true,
      }),
    );
    fireEvent.change(within(snooze).getByLabelText('Step 2: when'), { target: { value: 'bg' } });
    fireEvent.change(within(snooze).getByLabelText('Add a step to Snooze'), {
      target: { value: 'ai-summarize' },
    });
    await click(within(snooze).getByLabelText('Move step 3 up'));
    await click(within(snooze).getByLabelText('Remove step 1'));
    await vi.waitFor(async () =>
      expect((await saved()).list.find((a) => a.id === 'snooze')?.steps).toEqual([
        { atomic: 'ai-summarize', wait: true },
        { atomic: 'snooze', params: { days: 7 }, wait: false },
      ]),
    );
  });

  it('creates, duplicates and deletes actions, and adds them to the tray', async () => {
    render(<ActionsSettings />);
    await screen.findByText('Actions');
    await click(screen.getByRole('button', { name: /New action/ }));
    await vi.waitFor(async () => expect((await saved()).list).toHaveLength(8));
    const mine = (await saved()).list[7];
    expect(mine).toMatchObject({ label: 'New action', steps: [{ atomic: 'hide', wait: true }] });
    fireEvent.change(screen.getByLabelText('Add to the tray'), { target: { value: mine?.id } });
    await vi.waitFor(async () => expect((await saved()).tray).toContain(mine?.id));
    await click(screen.getByLabelText('Duplicate Bookmark'));
    await vi.waitFor(async () =>
      expect((await saved()).list.map((a) => a.label)).toContain('Bookmark copy'),
    );
    await click(screen.getByLabelText('Delete New action'));
    await vi.waitFor(async () => {
      const a = await saved();
      expect(a.list.some((x) => x.id === mine?.id)).toBe(false);
      expect(a.tray).not.toContain(mine?.id);
    });
    // Ghostify can't be deleted; built-ins reset instead.
    expect(screen.queryByLabelText('Delete Ghostify')).toBeNull();
  });

  it('orders and removes tray buttons, for all sites or one site', async () => {
    await sitesItem.setValue([{ ...DEVTO_SITE, label: 'DEV' }]);
    render(<ActionsSettings />);
    await screen.findByText('Long-press tray');
    const tray = within(screen.getByRole('region', { name: 'Long-press tray' }));
    await click(tray.getByLabelText('Move Snooze up'));
    await vi.waitFor(async () =>
      expect((await saved()).tray).toEqual([
        'queue',
        'bookmark-hide',
        'ghostify',
        'snooze',
        'later',
      ]),
    );
    await click(tray.getByLabelText('Remove Ghostify from the tray'));
    await vi.waitFor(async () => expect((await saved()).tray).toHaveLength(4));

    await vi.waitFor(() => expect(tray.getByRole('option', { name: 'DEV' })).toBeTruthy());
    fireEvent.change(tray.getByLabelText('Applies to'), { target: { value: 'devto' } });
    expect(tray.getByLabelText('Move Later up').closest('fieldset')?.disabled).toBe(true);
    await click(tray.getByRole('switch', { name: 'Own tray on DEV' }));
    await click(tray.getByLabelText('Remove Later from the tray'));
    await vi.waitFor(async () => {
      const a = await saved();
      expect(a.siteTrays.devto).toEqual(['queue', 'bookmark-hide', 'snooze']);
      expect(a.tray).toEqual(['queue', 'bookmark-hide', 'snooze', 'later']);
    });
    // A feed's own tray starts from its site's.
    fireEvent.change(tray.getByLabelText('Feed'), { target: { value: 'home-feed-1' } });
    expect(tray.getByText('Uses the tray of DEV')).toBeTruthy();
    await click(tray.getByRole('switch', { name: 'Own tray for home-feed-1' }));
    await click(tray.getByLabelText('Remove Snooze from the tray'));
    await vi.waitFor(async () => {
      const a = await saved();
      expect(a.feedTrays).toEqual({ 'devto|home-feed-1': ['queue', 'bookmark-hide'] });
      expect(a.siteTrays.devto).toEqual(['queue', 'bookmark-hide', 'snooze']);
    });
    expect(tray.getByRole('option', { name: 'home-feed-1 · / (own tray)' })).toBeTruthy();
    expect(tray.getByRole('option', { name: 'DEV (own tray and feed trays)' })).toBeTruthy();
    await click(tray.getByRole('switch', { name: 'Own tray for home-feed-1' }));
    await vi.waitFor(async () => expect((await saved()).feedTrays).toEqual({}));

    fireEvent.change(tray.getByLabelText('Feed'), { target: { value: '' } });
    await click(tray.getByRole('switch', { name: 'Own tray on DEV' }));
    await vi.waitFor(async () => expect((await saved()).siteTrays).toEqual({}));
  });

  it('adds Ghostify and others to the tray', async () => {
    render(<ActionsSettings />);
    await screen.findByText('Long-press tray');
    const tray = within(screen.getByRole('region', { name: 'Long-press tray' }));
    await click(tray.getByLabelText('Remove Ghostify from the tray'));
    await vi.waitFor(async () => expect((await saved()).tray).not.toContain('ghostify'));
    const add = tray.getByLabelText('Add to the tray');
    expect(
      within(add)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Add to the tray…', 'Ghostify', 'Bookmark only', 'View']);
    fireEvent.change(add, { target: { value: 'ghostify' } });
    await vi.waitFor(async () => expect((await saved()).tray.at(-1)).toBe('ghostify'));
  });

  it('orders the popup buttons, three and More, and adds and removes them', async () => {
    render(<ActionsSettings />);
    await screen.findByText('Popup buttons');
    const popup = within(screen.getByRole('region', { name: 'Popup buttons' }));
    const preview = () =>
      [...popup.getByRole('img', { name: 'Popup buttons preview' }).children].map(
        (c) => c.textContent,
      );
    expect(preview()).toEqual(['Queue', 'Bookmark', 'Ghostify', 'More']);
    expect(popup.getByText('In More')).toBeTruthy();
    await click(popup.getByLabelText('Move Snooze up'));
    await vi.waitFor(async () =>
      expect((await saved()).page).toEqual([
        'queue',
        'bookmark-hide',
        'ghostify',
        'snooze',
        'later',
      ]),
    );
    await click(popup.getByLabelText('Remove Queue from the popup'));
    await vi.waitFor(async () => expect((await saved()).page).toHaveLength(4));
    expect(preview()).toEqual(['Bookmark', 'Ghostify', 'Snooze', 'More']);
    await click(popup.getByLabelText('Remove Later from the popup'));
    await vi.waitFor(async () => expect((await saved()).page).toHaveLength(3));
    expect(preview()).toEqual(['Bookmark', 'Ghostify', 'Snooze']);
    expect(popup.queryByText('In More')).toBeNull();
    fireEvent.change(popup.getByLabelText('Add to the popup'), { target: { value: 'view' } });
    await vi.waitFor(async () => expect((await saved()).page.at(-1)).toBe('view'));
    // The tray keeps its own order.
    expect((await saved()).tray).toEqual(['queue', 'bookmark-hide', 'ghostify', 'later', 'snooze']);
  });

  it('drops a deleted action from the popup and the trays', async () => {
    render(<ActionsSettings />);
    await screen.findByText('Actions');
    await click(within(card('Bookmark')).getByLabelText('Duplicate Bookmark'));
    const popup = within(screen.getByRole('region', { name: 'Popup buttons' }));
    fireEvent.change(popup.getByLabelText('Add to the popup'), {
      target: { value: (await saved()).list.at(-1)?.id },
    });
    await vi.waitFor(async () => expect((await saved()).page).toHaveLength(6));
    await click(within(card('Bookmark copy')).getByLabelText('Delete Bookmark copy'));
    await vi.waitFor(async () => expect((await saved()).page).toHaveLength(5));
  });

  it('offers the tabs in settings, your own too, to an add-to-tab step', async () => {
    const { tabs, id } = newTab(DEFAULT_SETTINGS.tabs, 'Recipes');
    await saveSettings({ ...DEFAULT_SETTINGS, tabs });
    render(<ActionsSettings />);
    await screen.findByText('Actions');
    await click(within(card('Later')).getByRole('button', { name: 'Edit steps' }));
    const select = within(card('Later')).getByLabelText('Add to a tab: Tab');
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Queued', 'Bookmarked', 'Ghostified', 'Later', 'Viewed', 'Recipes']);
    fireEvent.change(select, { target: { value: id } });
    await vi.waitFor(async () =>
      expect((await saved()).list.find((a) => a.id === 'later')?.steps[1]?.params).toEqual({
        tab: id,
      }),
    );
  });

  it('edits the long press, and points to Appearance for labels', async () => {
    render(<ActionsSettings />);
    const link = await screen.findByRole('link', { name: 'Appearance → Labels' });
    expect(link.getAttribute('href')).toBe('#appearance');
    expect(screen.queryByRole('switch', { name: 'Show labels' })).toBeNull();
    expect(screen.queryByText(/Inbox/)).toBeNull();
    fireEvent.change(screen.getByLabelText('Long press (ms)'), { target: { value: '9999' } });
    await vi.waitFor(async () => expect((await saved()).longPressMs).toBe(1500));
  });
});
