import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { MARK_SVG, svgUrl } from '@/src/look/ghost-art';
import { db } from '@/src/store/db';
import { ghostify, setState } from '@/src/store/items';
import { DEFAULT_SETTINGS, saveSettings } from '@/src/store/settings';
import { getHiddenView } from '@/src/store/show-hidden';
import { normalizeTabs } from '@/src/store/tabs';
import { PopupApp as App } from '@/src/ui/PopupApp';

const draft = (id: string) => ({
  id,
  host: 'dev.to',
  siteId: 'devto',
  view: 'loggedOut' as const,
  title: `Post ${id}`,
  excerpt: '',
  url: `https://dev.to/x/${id}`,
});

/** Saves posts a..g: a, b in Later; c bookmarked; d, e ghostified; f snoozed; g queued. */
async function seed() {
  let t = 1;
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) await ghostify(draft(id), t++);
  await setState('dev.to:g', 'queued');
  await setState('dev.to:a', 'later');
  await setState('dev.to:b', 'later');
  await setState('dev.to:c', 'bookmark');
  await setState('dev.to:f', 'snoozed', Date.now() + 3600e3);
}
const titles = () => screen.queryAllByRole('link').map((l) => l.textContent);
const tab = (name: RegExp) => screen.getByRole('tab', { name });

beforeEach(async () => {
  await db.items.clear();
  await saveSettings(DEFAULT_SETTINGS);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('popup', () => {
  it('shows the Ghostify mark as its logo', async () => {
    const { container } = render(<App />);
    await screen.findByText(/Nothing queued today/);
    const logo = container.querySelector('header img');
    expect(logo?.getAttribute('src')).toBe(svgUrl(MARK_SVG));
    expect(logo?.getAttribute('aria-hidden')).toBe('true');
  });

  it('opens on Queued, with Bookmarked and Ghostified tabs and their counts', async () => {
    await seed();
    render(<App />);
    await vi.waitFor(() => expect(titles()).toEqual(['Post g']));
    expect(tab(/Queued/).getAttribute('aria-selected')).toBe('true');
    expect(tab(/Queued/).textContent).toContain('1');
    expect(within(screen.getByRole('region', { name: 'Today' })).getByText('Post g')).toBeTruthy();
    expect(tab(/Bookmarked/).textContent).toContain('1');
    expect(tab(/Ghostified/).textContent).toContain('2');
    fireEvent.click(tab(/Bookmarked/));
    await vi.waitFor(() => expect(titles()).toEqual(['Post c']));
    fireEvent.click(tab(/Ghostified/));
    // Newest first.
    await vi.waitFor(() => expect(titles()).toEqual(['Post e', 'Post d']));
  });

  it('shows Later and Snoozed from the More menu, in its slot', async () => {
    await seed();
    render(<App />);
    const more = await screen.findByRole('button', { name: /more lists/ });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(more);
    const menu = screen.getByRole('menu');
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: /Snoozed/ }));
    expect(screen.queryByRole('menu')).toBeNull();
    await vi.waitFor(() => expect(titles()).toEqual(['Post f']));
    expect(screen.getByRole('button', { name: /Snoozed: more lists/ })).toBeTruthy();
    expect(screen.getByText(/Shows again/)).toBeTruthy();
    // Escape closes the menu; Later from it lists all of Later.
    fireEvent.click(screen.getByRole('button', { name: /more lists/ }));
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /more lists/ }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Later/ }));
    await vi.waitFor(() => expect(titles()).toEqual(['Post a', 'Post b']));
    // Back on a main tab, the slot says More again.
    fireEvent.click(tab(/Queued/));
    expect(screen.getByRole('button', { name: 'More: more lists' })).toBeTruthy();
  });

  it('follows the tab settings: order, names, Queued for Inbox, and More only when needed', async () => {
    await seed();
    await saveSettings({
      ...DEFAULT_SETTINGS,
      tabs: normalizeTabs({
        list: [{ id: 'later', label: 'Read it this weekend' }],
        popup: ['later', 'bookmark', 'inbox', 'viewed'],
      }),
    });
    render(<App />);
    // It opens on its first tab, which is cut to fit, with its full name on hover.
    await vi.waitFor(() =>
      expect(tab(/Read it this weekend/).getAttribute('aria-selected')).toBe('true'),
    );
    expect(tab(/Read it this weekend/).textContent).toContain('Read it t…');
    expect(tab(/Read it this weekend/).getAttribute('title')).toBe('Read it this weekend');
    await vi.waitFor(() => expect(titles()).toEqual(['Post a', 'Post b']));
    expect(screen.getAllByRole('tab').map((t) => t.getAttribute('title') ?? t.textContent)).toEqual(
      [
        'Read it this weekend',
        expect.stringContaining('Bookmarked'),
        expect.stringContaining('Queued'),
      ],
    );
    fireEvent.click(screen.getByRole('button', { name: /more lists/ }));
    expect(screen.getAllByRole('menuitemradio').map((b) => b.textContent)).toEqual(['Viewed0']);
    cleanup();
    // Three tabs or fewer: no More; Queued turned off.
    await saveSettings({
      ...DEFAULT_SETTINGS,
      tabs: normalizeTabs({ popup: ['ghost', 'bookmark'] }),
    });
    render(<App />);
    await vi.waitFor(() => expect(tab(/Ghostified/).getAttribute('aria-selected')).toBe('true'));
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /more lists/ })).toBeNull();
  });

  it('shows each tab’s empty state', async () => {
    render(<App />);
    await screen.findByText(/Nothing queued today\. Long-press the ghost/);
    fireEvent.click(tab(/Bookmarked/));
    await screen.findByText('No bookmarks yet');
    fireEvent.click(tab(/Ghostified/));
    await screen.findByText('No ghosts here');
  });

  it('groups Queued by day, latest first, and says when nothing was queued today', async () => {
    await ghostify(draft('old'), 1);
    await ghostify(draft('older'), 2);
    await setState('dev.to:old', 'queued', undefined, Date.now() - 86_400_000);
    await setState('dev.to:older', 'queued', undefined, new Date(2025, 0, 15, 12).getTime());
    render(<App />);
    await vi.waitFor(() => expect(titles()).toEqual(['Post old', 'Post older']));
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual([
      'Today',
      'Yesterday',
      'Wed, Jan 15, 2025',
    ]);
    expect(screen.getByText('Nothing queued today.')).toBeTruthy();
  });

  it('unghosts from a card, with Undo', async () => {
    await seed();
    render(<App />);
    fireEvent.click(tab(/Ghostified/));
    await vi.waitFor(() => expect(titles()).toEqual(['Post e', 'Post d']));
    const [unghostE] = screen.getAllByLabelText(/Unghostify/);
    await act(async () => {
      fireEvent.click(unghostE as HTMLElement);
    });
    await vi.waitFor(() => expect(titles()).toEqual(['Post d']));
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await vi.waitFor(() => expect(titles()).toEqual(['Post e', 'Post d']));
  });

  it('moves between tabs with the arrow keys', async () => {
    render(<App />);
    await screen.findByText(/Nothing queued today/);
    tab(/Queued/).focus();
    fireEvent.keyDown(tab(/Queued/), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(tab(/Bookmarked/));
    fireEvent.keyDown(document.activeElement as Element, { key: 'End' });
    expect(document.activeElement?.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('picks how hidden posts show from the header menu', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Hidden/ }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Showing hidden/ }));
    await screen.findByRole('button', { name: /Showing hidden/ });
    expect(await getHiddenView()).toBe('shown');
  });

  it('shows the open web page as a card in the 420 px popup, and no card for other tabs', async () => {
    const { container, unmount } = render(<App />);
    await screen.findByText(/Nothing queued today/);
    expect(container.querySelector('main')?.className).toContain('w-[420px]');
    expect(screen.queryByRole('region', { name: 'This page' })).toBeNull();
    unmount();
    vi.spyOn(fakeBrowser.tabs, 'query').mockResolvedValue([
      { id: 1, url: 'https://blog.test/canoe', title: 'Canoe' },
    ] as never);
    render(<App />);
    const card = await screen.findByRole('region', { name: 'This page' });
    // A page the popup can't read keeps its URL.
    expect(within(card).getByText('Canoe')).toBeTruthy();
    expect(within(card).getByText('blog.test')).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'Bookmark' })).toBeTruthy();
  });
});
