import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { sitesItem } from '@/src/sites/registry';
import { BUILTIN_ACTIONS, DEFAULT_ACTIONS } from '@/src/store/actions';
import { getSettings } from '@/src/store/settings';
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
      expect((await saved()).list.find((a) => a.id === 'later')).toEqual(BUILTIN_ACTIONS[3]),
    );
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
    await vi.waitFor(async () => expect((await saved()).list).toHaveLength(6));
    const mine = (await saved()).list[5];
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
    render(<ActionsSettings />);
    await screen.findByText('Long-press tray');
    await click(screen.getByLabelText('Move Snooze up'));
    await vi.waitFor(async () =>
      expect((await saved()).tray).toEqual(['bookmark-hide', 'bookmark-only', 'snooze', 'later']),
    );
    await click(screen.getByLabelText('Remove Bookmark only from the tray'));
    await vi.waitFor(async () => expect((await saved()).tray).toHaveLength(3));

    await vi.waitFor(() => expect(screen.getByRole('option', { name: 'DEV' })).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Applies to'), { target: { value: 'devto' } });
    expect(screen.getByLabelText('Move Later up').closest('fieldset')?.disabled).toBe(true);
    await click(screen.getByRole('switch', { name: 'Own tray on DEV' }));
    await click(screen.getByLabelText('Remove Later from the tray'));
    await vi.waitFor(async () => {
      const a = await saved();
      expect(a.siteTrays.devto).toEqual(['bookmark-hide', 'snooze']);
      expect(a.tray).toEqual(['bookmark-hide', 'snooze', 'later']);
    });
    await click(screen.getByRole('switch', { name: 'Own tray on DEV' }));
    await vi.waitFor(async () => expect((await saved()).siteTrays).toEqual({}));
  });

  it('edits the label look, inbox size and long press', async () => {
    render(<ActionsSettings />);
    await screen.findByText('Labels');
    fireEvent.change(screen.getByLabelText('Size (px)'), { target: { value: '14' } });
    await click(screen.getByRole('switch', { name: 'Show labels' }));
    fireEvent.change(screen.getByLabelText('Items in Inbox (the first of Later)'), {
      target: { value: '8' },
    });
    fireEvent.change(screen.getByLabelText('Long press (ms)'), { target: { value: '9999' } });
    await vi.waitFor(async () => {
      const a = await saved();
      expect(a.label).toMatchObject({ size: 14, show: false });
      expect(a).toMatchObject({ inboxSize: 8, longPressMs: 1500 });
    });
    await click(screen.getByRole('button', { name: /Reset labels/ }));
    await vi.waitFor(async () => expect((await saved()).label).toEqual(DEFAULT_ACTIONS.label));
  });
});
