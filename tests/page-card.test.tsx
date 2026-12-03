import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { savePage } from '@/src/background/page';
import * as messaging from '@/src/messaging';
import { db } from '@/src/store/db';
import { PageCardView } from '@/src/ui/PageCard';
import type { OpenPage } from '@/src/ui/page-draft';
import { useToast } from '@/src/ui/Toast';

const article = { title: 'Canoe', html: '<p>Cedar</p>', text: 'Cedar' };

const page: OpenPage = {
  draft: {
    id: 'p1',
    host: 'blog.test',
    siteId: 'blog',
    view: 'any',
    title: 'Building a cedar canoe',
    excerpt: '',
    url: 'https://blog.test/canoe',
    kind: 'post',
    page: 'item',
  },
  keys: ['blog.test:p1', 'blog.test:feed-id'],
  role: 'item',
  article: () => article,
};

/** The card with a live item and a toast, as the popup gives it. */
function Card({ captureOffline = false }: { captureOffline?: boolean }) {
  const toast = useToast();
  const item = useLiveQuery(async () => (await db.items.bulkGet(page.keys)).find((i) => i));
  return (
    <>
      <PageCardView page={page} item={item} captureOffline={captureOffline} toast={toast} />
      {toast.view}
    </>
  );
}

const button = (name: RegExp) => screen.getByRole('button', { name });
const pressed = () =>
  screen
    .getAllByRole('button')
    .filter((b) => b.getAttribute('aria-pressed') === 'true')
    .map((b) => b.textContent);

let send: ReturnType<typeof vi.spyOn>;
beforeEach(async () => {
  await db.items.clear();
  await db.contents.clear();
  send = vi
    .spyOn(messaging, 'sendMessage')
    .mockImplementation(
      (async (_: string, req: Parameters<typeof savePage>[0]) =>
        (await savePage(req)).item) as never,
    );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PageCardView', () => {
  it('shows the page with its kind and feed item chip, and the four lists', () => {
    render(<Card />);
    expect(screen.getByText('Building a cedar canoe')).toBeTruthy();
    expect(screen.getByText(/blog\.test · Post/)).toBeTruthy();
    expect(screen.getByText('feed item')).toBeTruthy();
    for (const name of [/^Bookmark$/, /^Later$/, /^Snooze$/, /^Ghostify$/])
      expect(button(name)).toBeTruthy();
    expect(pressed()).toEqual([]);
  });

  it('saves to a list, fills its button and moves to another', async () => {
    render(<Card />);
    fireEvent.click(button(/^Bookmark$/));
    await vi.waitFor(() => expect(pressed()).toEqual(['Bookmarked']));
    expect(send).toHaveBeenCalledWith('savePage', {
      draft: page.draft,
      keys: page.keys,
      state: 'bookmark',
      snoozeUntil: undefined,
      article: undefined,
    });
    expect(screen.getByRole('status').textContent).toContain('Saved to Bookmarked.');
    fireEvent.click(button(/^Later$/));
    await vi.waitFor(() => expect(pressed()).toEqual(['Later']));
    expect(await db.items.get('blog.test:p1')).toMatchObject({ state: 'later', page: 'item' });
    // Undo puts it back where it was.
    fireEvent.click(within(screen.getByRole('status')).getByRole('button', { name: 'Undo' }));
    await vi.waitFor(() => expect(pressed()).toEqual(['Bookmarked']));
  });

  it('removes the page from its list with the filled button, with Undo', async () => {
    render(<Card />);
    fireEvent.click(button(/^Ghostify$/));
    await vi.waitFor(() => expect(pressed()).toEqual(['Ghostified']));
    fireEvent.click(button(/Ghostified/));
    await vi.waitFor(() => expect(pressed()).toEqual([]));
    expect(await db.items.count()).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await vi.waitFor(() => expect(pressed()).toEqual(['Ghostified']));
  });

  it('snoozes from its presets and names the time', async () => {
    render(<Card />);
    fireEvent.click(button(/^Snooze/));
    fireEvent.click(screen.getByRole('menuitem', { name: /Tomorrow/ }));
    await vi.waitFor(() => expect(pressed()).toHaveLength(1));
    const item = await db.items.get('blog.test:p1');
    expect(item?.state).toBe('snoozed');
    expect(screen.getByTitle(/Snoozed until/).getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps an offline copy when the setting or the checkbox asks for one', async () => {
    const { unmount } = render(<Card captureOffline />);
    const box = screen.getByRole('checkbox', { name: /Offline copy/ }) as HTMLInputElement;
    expect(box.checked).toBe(true);
    fireEvent.click(button(/^Later$/));
    await vi.waitFor(() => expect(screen.queryByRole('checkbox')).toBeNull());
    expect(await db.contents.get('blog.test:p1')).toMatchObject(article);
    unmount();
    await act(() => db.items.clear());
    await db.contents.clear();
    render(<Card />);
    fireEvent.click(screen.getByRole('checkbox', { name: /Offline copy/ }));
    fireEvent.click(button(/^Bookmark$/));
    await vi.waitFor(() => expect(pressed()).toEqual(['Bookmarked']));
    expect(await db.contents.get('blog.test:p1')).toMatchObject(article);
  });

  it('moves the feed item a page shares its record with', async () => {
    await savePage({
      draft: { ...page.draft, id: 'feed-id' },
      keys: ['blog.test:feed-id'],
      state: 'ghost',
    });
    render(<Card />);
    await vi.waitFor(() => expect(pressed()).toEqual(['Ghostified']));
    fireEvent.click(button(/^Bookmark$/));
    await vi.waitFor(() => expect(pressed()).toEqual(['Bookmarked']));
    expect(screen.getByRole('status').textContent).toContain('Moved to Bookmarked.');
    expect(await db.items.count()).toBe(1);
  });
});
