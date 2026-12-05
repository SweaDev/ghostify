import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ActionServices } from '@/src/actions/define';
import { savePage } from '@/src/background/page';
import * as messaging from '@/src/messaging';
import { DEFAULT_ACTIONS, pageFor, type TopAction } from '@/src/store/actions';
import { db } from '@/src/store/db';
import { BUTTON } from '@/src/store/glyph';
import { DEFAULT_SETTINGS, type Settings } from '@/src/store/settings';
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

const services: ActionServices = {
  enrich: async () => {},
  embed: async () => {},
  copy: async () => {},
};
/** A custom action with a name too long for a slot. */
const mine: TopAction = {
  id: 'custom-1',
  label: 'Read it this weekend',
  enabled: true,
  glyph: BUTTON,
  steps: [
    { atomic: 'hide', wait: true },
    { atomic: 'add-to-tab', params: { tab: 'later' }, wait: true },
  ],
};
let settings: Settings;
const withPage = (ids: string[], extra: TopAction[] = []): Settings => ({
  ...DEFAULT_SETTINGS,
  actions: { ...DEFAULT_ACTIONS, list: [...DEFAULT_ACTIONS.list, mine, ...extra], page: ids },
});

/** The card with a live item and a toast, as the popup gives it. */
function Card({ captureOffline = false }: { captureOffline?: boolean }) {
  const toast = useToast();
  const item = useLiveQuery(async () => (await db.items.bulkGet(page.keys)).find((i) => i));
  return (
    <>
      <PageCardView
        page={page}
        item={item}
        captureOffline={captureOffline}
        actions={pageFor(settings.actions)}
        tabs={settings.tabs}
        toast={toast}
      />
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
const more = () => screen.getByTitle(/More actions/);
const menuItem = (name: RegExp) => screen.getByRole('menuitem', { name });

beforeEach(async () => {
  await db.items.clear();
  await db.contents.clear();
  settings = withPage(DEFAULT_ACTIONS.page);
  send = vi
    .spyOn(messaging, 'sendMessage')
    .mockImplementation((async (_: string, req: Parameters<typeof savePage>[0]) =>
      savePage(req, settings, services)) as never);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PageCardView', () => {
  it('shows the page with its kind and feed item chip, three actions and More', () => {
    render(<Card />);
    expect(screen.getByText('Building a cedar canoe')).toBeTruthy();
    expect(screen.getByText(/blog\.test · Post/)).toBeTruthy();
    expect(screen.getByText('feed item')).toBeTruthy();
    const row = screen.getAllByRole('button').map((b) => b.textContent);
    expect(row).toEqual(['Bookmark', 'Ghostify', 'Later', 'More']);
    expect(pressed()).toEqual([]);
    fireEvent.click(more());
    expect(screen.getAllByRole('menuitem').map((b) => b.textContent)).toEqual(['Snooze']);
  });

  it('shows each action’s glyph, Ghostify’s as the ghost button’s', () => {
    render(<Card />);
    const svgOf = (name: RegExp) => button(name).querySelector('.glyph svg');
    expect(svgOf(/^Bookmark$/)?.innerHTML).toContain('g-body');
    expect(svgOf(/^Later$/)?.innerHTML).toContain('<circle cx="12" cy="12" r="9.2"');
    // The default look's ghost stays the sticker.
    expect(button(/^Ghostify$/).querySelector('img')).toBeTruthy();
    fireEvent.click(more());
    expect(menuItem(/Snooze/).querySelector('.glyph svg')).toBeTruthy();
  });

  it('runs an action, fills its button and moves to another', async () => {
    render(<Card />);
    fireEvent.click(button(/^Bookmark$/));
    await vi.waitFor(() => expect(pressed()).toEqual(['Bookmarked']));
    expect(send).toHaveBeenCalledWith('savePage', {
      draft: page.draft,
      keys: page.keys,
      actionId: 'bookmark-hide',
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

  it('snoozes from More with a picked time, shows it on More and removes it there', async () => {
    render(<Card />);
    fireEvent.click(more());
    fireEvent.click(menuItem(/^Snooze/));
    fireEvent.click(menuItem(/Tomorrow/));
    await vi.waitFor(async () =>
      expect((await db.items.get('blog.test:p1'))?.state).toBe('snoozed'),
    );
    const item = await db.items.get('blog.test:p1');
    expect(send.mock.calls[0]?.[1]).toMatchObject({
      actionId: 'snooze',
      snoozeUntil: item?.snoozeUntil,
    });
    await vi.waitFor(() => expect(screen.getByTitle(/Snoozed until .*More actions/)).toBeTruthy());
    expect(pressed()).toEqual([]);
    fireEvent.click(more());
    fireEvent.click(menuItem(/Remove from Snoozed/));
    await vi.waitFor(async () => expect(await db.items.count()).toBe(0));
  });

  it('snoozes from a button when Snooze is one of the first three', async () => {
    settings = withPage(['snooze', 'later']);
    render(<Card />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Snooze', 'Later']);
    fireEvent.click(button(/^Snooze/));
    fireEvent.click(menuItem(/Tomorrow/));
    await vi.waitFor(() => expect(pressed()).toHaveLength(1));
    expect(screen.getByTitle(/Snoozed until .*Remove/).getAttribute('aria-pressed')).toBe('true');
  });

  it('runs a custom action, its long name cut with the full name on hover', async () => {
    settings = withPage([mine.id, 'later']);
    render(<Card />);
    const b = button(/^Read it t…$/);
    expect(b.getAttribute('title')).toBe('Read it this weekend');
    expect(within(b).getByTitle('Read it this weekend')).toBeTruthy();
    fireEvent.click(b);
    await vi.waitFor(() => expect(pressed()).toEqual(['Later']));
    expect(await db.items.get('blog.test:p1')).toMatchObject({ state: 'later' });
  });

  it('shows a list no button stands for on More', async () => {
    settings = withPage(['bookmark-hide', 'later']);
    await savePage(
      { draft: page.draft, keys: page.keys, actionId: 'view' },
      withPage(['view']),
      services,
    );
    render(<Card />);
    await vi.waitFor(() => expect(more().textContent).toContain('Viewed'));
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Bookmark',
      'Later',
      'Viewed',
    ]);
    fireEvent.click(more());
    expect(screen.getAllByRole('menuitem').map((b) => b.textContent)).toEqual([
      'Remove from Viewed',
    ]);
  });

  it('names lists by the tab settings, and fills the action that adds to a tab of your own', async () => {
    const recipes: TopAction = {
      id: 'custom-2',
      label: 'Recipe',
      enabled: true,
      glyph: BUTTON,
      steps: [{ atomic: 'add-to-tab', params: { tab: 'tab-recipes' }, wait: true }],
    };
    settings = {
      ...withPage(['later', recipes.id], [recipes]),
      tabs: {
        list: [
          ...DEFAULT_SETTINGS.tabs.list.map((t) =>
            t.id === 'later' ? { ...t, label: 'Read later' } : t,
          ),
          { id: 'tab-recipes', label: 'Recipes', glyph: BUTTON },
        ],
        popup: DEFAULT_SETTINGS.tabs.popup,
        inboxGlyph: DEFAULT_SETTINGS.tabs.inboxGlyph,
      },
    };
    render(<Card />);
    fireEvent.click(button(/^Later$/));
    await vi.waitFor(() => expect(pressed()).toEqual(['Read later']));
    expect(screen.getByRole('status').textContent).toContain('Saved to Read later.');
    await act(() => db.items.update('blog.test:p1', { state: 'tab-recipes' }));
    await vi.waitFor(() => expect(pressed()).toEqual(['Recipes']));
    expect(button(/Recipes/).getAttribute('title')).toBe('In Recipes. Remove?');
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
    await savePage(
      {
        draft: { ...page.draft, id: 'feed-id' },
        keys: ['blog.test:feed-id'],
        actionId: 'ghostify',
      },
      settings,
      services,
    );
    render(<Card />);
    await vi.waitFor(() => expect(pressed()).toEqual(['Ghostified']));
    fireEvent.click(button(/^Bookmark$/));
    await vi.waitFor(() => expect(pressed()).toEqual(['Bookmarked']));
    expect(screen.getByRole('status').textContent).toContain('Moved to Bookmarked.');
    expect(await db.items.count()).toBe(1);
  });
});
