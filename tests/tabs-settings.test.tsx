import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { glyphSvg } from '@/src/look/button-look';
import { db } from '@/src/store/db';
import { art, BUTTON } from '@/src/store/glyph';
import { ghostify, setState } from '@/src/store/items';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/src/store/settings';
import { MAX_TABS, newTab } from '@/src/store/tabs';
import { TabsSettings } from '@/src/ui/TabsSettings';

afterEach(cleanup);
beforeEach(() => db.items.clear());

const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const saved = async () => (await getSettings()).tabs;
const popup = () => within(screen.getByRole('region', { name: 'Popup tabs' }));
const preview = () =>
  [...popup().getByRole('img', { name: 'Popup tabs preview' }).children].map((c) => c.textContent);

describe('Settings → Tabs', () => {
  it('orders the popup’s tabs, Queued too, three and More', async () => {
    render(<TabsSettings />);
    await screen.findByText('Popup tabs');
    expect(preview()).toEqual(['Queued', 'Bookmarked', 'Ghostified', 'More']);
    expect(popup().getByText('In More')).toBeTruthy();
    await click(popup().getByLabelText('Move Queued down'));
    await vi.waitFor(async () =>
      expect((await saved()).popup).toEqual(['bookmark', 'queued', 'ghost', 'later', 'snoozed']),
    );
    expect(preview()).toEqual(['Bookmarked', 'Queued', 'Ghostified', 'More']);
    // Queued can be turned off too; Viewed added.
    await click(popup().getByLabelText('Remove Queued from the popup'));
    const add = popup().getByLabelText('Add to the popup');
    expect(
      within(add)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Add to the popup…', 'Queued', 'Viewed']);
    fireEvent.change(add, { target: { value: 'viewed' } });
    await vi.waitFor(async () =>
      expect((await saved()).popup).toEqual(['bookmark', 'ghost', 'later', 'snoozed', 'viewed']),
    );
    await click(popup().getByLabelText('Remove Later from the popup'));
    await click(popup().getByLabelText('Remove Snoozed from the popup'));
    await vi.waitFor(async () => expect((await saved()).popup).toHaveLength(3));
    expect(preview()).toEqual(['Bookmarked', 'Ghostified', 'Viewed']);
    expect(popup().queryByText('In More')).toBeNull();
  });

  it('renames a tab, cuts a long name in the preview and resets it', async () => {
    render(<TabsSettings />);
    await screen.findByText('Popup tabs');
    const tabs = within(screen.getByRole('region', { name: 'Tabs' }));
    expect(tabs.queryByText(/Inbox/)).toBeNull();
    fireEvent.change(tabs.getByLabelText('Name of Bookmarked'), {
      target: { value: 'Keep forever and ever' },
    });
    await vi.waitFor(async () =>
      expect((await saved()).list[1]).toMatchObject({
        id: 'bookmark',
        label: 'Keep forever and ever',
      }),
    );
    expect(preview()[1]).toBe('Keep fore…');
    expect(popup().getByTitle('Keep forever and ever')).toBeTruthy();
    await click(tabs.getByLabelText("Reset Bookmarked's name"));
    await vi.waitFor(async () => expect((await saved()).list[1]?.label).toBe('Bookmarked'));
  });

  it('makes a tab of your own, named, in the popup too', async () => {
    render(<TabsSettings />);
    await screen.findByText('Popup tabs');
    const tabs = within(screen.getByRole('region', { name: 'Tabs' }));
    await click(tabs.getByRole('button', { name: 'New tab' }));
    await vi.waitFor(async () => expect((await saved()).list.at(-1)?.label).toBe('New tab'));
    fireEvent.change(tabs.getByLabelText('Name of New tab'), { target: { value: 'Recipes' } });
    await vi.waitFor(async () => expect((await saved()).list.at(-1)?.label).toBe('Recipes'));
    const t = await saved();
    expect(t.popup.at(-1)).toBe(t.list.at(-1)?.id);
    expect(popup().getByText('Recipes')).toBeTruthy();
    // Built-in tabs can't be deleted.
    expect(tabs.queryByLabelText('Delete Bookmarked')).toBeNull();
  });

  it('deletes a tab of your own, moving its posts and steps where you pick', async () => {
    const { tabs: t, id } = newTab(DEFAULT_SETTINGS.tabs, 'Recipes');
    const fill = { atomic: 'add-to-tab', params: { tab: id }, wait: true };
    await saveSettings({
      ...DEFAULT_SETTINGS,
      tabs: t,
      actions: {
        ...DEFAULT_SETTINGS.actions,
        list: [
          ...DEFAULT_SETTINGS.actions.list,
          { id: 'custom-1', label: 'Recipe', enabled: true, glyph: BUTTON, steps: [fill] },
        ],
      },
    });
    for (const k of ['a', 'b']) {
      await ghostify({
        id: k,
        host: 'dev.to',
        siteId: 'devto',
        view: 'any',
        title: k,
        excerpt: '',
      });
      await setState(`dev.to:${k}`, id);
    }
    render(<TabsSettings />);
    await screen.findByText('Popup tabs');
    const tabs = within(screen.getByRole('region', { name: 'Tabs' }));
    await click(tabs.getByLabelText('Delete Recipes'));
    const confirm = within(tabs.getByRole('group', { name: 'Delete Recipes' }));
    await vi.waitFor(() => expect(confirm.getByText('Move its 2 posts to')).toBeTruthy());
    const to = confirm.getByLabelText('Move its posts to');
    expect(
      within(to)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Queued', 'Bookmarked', 'Ghostified', 'Later', 'Viewed']);
    expect((to as HTMLSelectElement).value).toBe('ghost');
    fireEvent.change(to, { target: { value: 'bookmark' } });
    await click(confirm.getByRole('button', { name: 'Delete tab' }));
    await vi.waitFor(async () => expect((await saved()).list.some((x) => x.id === id)).toBe(false));
    const s = await getSettings();
    expect(s.tabs.popup).not.toContain(id);
    expect(s.actions.list.at(-1)?.steps[0]?.params).toEqual({ tab: 'bookmark' });
    expect((await db.items.toArray()).map((i) => i.state)).toEqual(['bookmark', 'bookmark']);
  });

  it('stops offering New tab at the limit', async () => {
    let t = DEFAULT_SETTINGS.tabs;
    for (let i = 0; i < MAX_TABS; i++) t = newTab(t, `T${i}`).tabs;
    await saveSettings({ ...DEFAULT_SETTINGS, tabs: t });
    render(<TabsSettings />);
    await vi.waitFor(() => expect(screen.getByDisplayValue(`T${MAX_TABS - 1}`)).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'New tab' })).toBeNull();
  });
  it('picks each tab’s glyph, Queued’s too', async () => {
    render(<TabsSettings />);
    const queued = await screen.findByLabelText('Queued glyph: Queue');
    await click(queued);
    await click(screen.getByRole('button', { name: 'Star' }));
    await vi.waitFor(async () =>
      expect((await saved()).list.find((t) => t.id === 'queued')?.glyph).toEqual(art('star')),
    );
    await click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByLabelText('Ghostified glyph: Same as ghost button')).toBeTruthy();
    // The popup preview shows the new Queued glyph.
    const queuedSlot = popup().getByRole('img', { name: 'Popup tabs preview' }).children[0];
    expect(queuedSlot?.querySelector('.glyph svg')?.innerHTML).toBe(
      document
        .createRange()
        .createContextualFragment(glyphSvg(art('star')))
        .querySelector('svg')?.innerHTML,
    );
    await click(screen.getByLabelText('Viewed glyph: Eye'));
    await click(screen.getByRole('button', { name: 'Heart' }));
    await vi.waitFor(async () =>
      expect((await saved()).list.find((t) => t.id === 'viewed')?.glyph).toEqual(art('heart')),
    );
  });
});
