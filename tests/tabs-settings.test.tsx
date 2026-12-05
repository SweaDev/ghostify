import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { getSettings } from '@/src/store/settings';
import { INBOX } from '@/src/store/tabs';
import { TabsSettings } from '@/src/ui/TabsSettings';

afterEach(cleanup);

const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const saved = async () => (await getSettings()).tabs;
const popup = () => within(screen.getByRole('region', { name: 'Popup tabs' }));
const preview = () =>
  [...popup().getByRole('img', { name: 'Popup tabs preview' }).children].map((c) => c.textContent);

describe('Settings → Tabs', () => {
  it('orders the popup’s tabs, Inbox too, three and More', async () => {
    render(<TabsSettings />);
    await screen.findByText('Popup tabs');
    expect(preview()).toEqual(['Inbox', 'Bookmarked', 'Ghostified', 'More']);
    expect(popup().getByText('In More')).toBeTruthy();
    await click(popup().getByLabelText('Move Inbox down'));
    await vi.waitFor(async () =>
      expect((await saved()).popup).toEqual(['bookmark', INBOX, 'ghost', 'later', 'snoozed']),
    );
    expect(preview()).toEqual(['Bookmarked', 'Inbox', 'Ghostified', 'More']);
    // Inbox can be turned off too; Viewed added.
    await click(popup().getByLabelText('Remove Inbox from the popup'));
    const add = popup().getByLabelText('Add to the popup');
    expect(
      within(add)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Add to the popup…', 'Inbox', 'Viewed']);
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
    expect(tabs.getByText('Inbox')).toBeTruthy();
    expect(tabs.queryByLabelText('Name of Inbox')).toBeNull();
    fireEvent.change(tabs.getByLabelText('Name of Bookmarked'), {
      target: { value: 'Keep forever and ever' },
    });
    await vi.waitFor(async () =>
      expect((await saved()).list[0]).toMatchObject({
        id: 'bookmark',
        label: 'Keep forever and ever',
      }),
    );
    expect(preview()[1]).toBe('Keep fore…');
    expect(popup().getByTitle('Keep forever and ever')).toBeTruthy();
    await click(tabs.getByLabelText("Reset Bookmarked's name"));
    await vi.waitFor(async () => expect((await saved()).list[0]?.label).toBe('Bookmarked'));
  });
});
