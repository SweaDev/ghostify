import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { registerHandlers } from '@/src/background/handlers';
import { removeAllListeners } from '@/src/messaging';
import { db } from '@/src/store/db';
import { ghostify } from '@/src/store/items';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/src/store/settings';
import { normalizeTabs } from '@/src/store/tabs';
import { Dashboard } from '@/src/ui/dashboard/Dashboard';
import { OLLAMA_AI } from './ollama-ai';

const draft = (id: string, extra = {}) => ({
  id,
  host: 'dev.to',
  siteId: 'devto',
  view: 'loggedOut' as const,
  title: `Post ${id}`,
  excerpt: `About ${id}`,
  url: `https://dev.to/x/${id}`,
  ...extra,
});

beforeEach(async () => {
  await db.items.clear();
  await saveSettings(DEFAULT_SETTINGS);
  // The page runs actions in the background; fakeBrowser is reset before each test.
  removeAllListeners();
  registerHandlers();
});
afterEach(cleanup);

const tab = (name: RegExp) => screen.getByRole('tab', { name });
const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
/** The page opens on Queued; most tests work on Ghostified. */
const openGhostified = async () => {
  render(<Dashboard />);
  await click(await screen.findByRole('tab', { name: /Ghostified/ }));
};

describe('dashboard', () => {
  it('opens on Queued, with the tab order and names of the popup', async () => {
    render(<Dashboard />);
    await screen.findByText(/Nothing queued today/);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.replace(/\d+$/, ''))).toEqual([
      'Queued',
      'Bookmarked',
      'Ghostified',
      'Later',
      'Snoozed',
      'Viewed',
    ]);
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');
  });

  it('lists the popup’s tabs in its order with their names, then the rest', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      tabs: normalizeTabs({
        list: [{ id: 'later', label: 'Read later' }],
        popup: ['later', 'ghost'],
      }),
    });
    render(<Dashboard />);
    await vi.waitFor(() =>
      expect(screen.getAllByRole('tab').map((t) => t.textContent?.replace(/\d+$/, ''))).toEqual([
        'Read later',
        'Ghostified',
        'Queued',
        'Bookmarked',
        'Snoozed',
        'Viewed',
      ]),
    );
    expect(tab(/Read later/).getAttribute('aria-selected')).toBe('true');
  });

  it('shows tabs with counts and moves items between them with actions', async () => {
    await ghostify(draft('a'), 1);
    await ghostify(draft('b'), 2);
    await openGhostified();
    await screen.findByText('Post b');
    await vi.waitFor(() => expect(tab(/Ghostified/).textContent).toContain('2'));

    const card = screen.getByText('Post a').closest('article') as HTMLElement;
    expect(within(card).queryByLabelText('Ghostify')).toBeNull();
    await click(within(card).getByLabelText('Later'));
    await vi.waitFor(() => expect(screen.queryByText('Post a')).toBeNull());
    await vi.waitFor(() => expect(tab(/Later/).textContent).toContain('1'));

    await click(tab(/Later/));
    await screen.findByText('Post a');
    await click(screen.getByLabelText('Bookmark only'));
    await vi.waitFor(() => expect(screen.getByText('Nothing saved for later')).toBeTruthy());
    await click(tab(/Bookmarked/));
    await screen.findByText('Shown on the site');
    expect(await db.items.get('dev.to:a')).toMatchObject({
      state: 'bookmark',
      pin: 'bookmark-only',
    });

    await click(screen.getByLabelText('Ghostify'));
    await screen.findByText('No bookmarks yet');
    await click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Shown on the site')).toBeTruthy();
  });

  it('unghosts from the list', async () => {
    await ghostify(draft('a'));
    await openGhostified();
    await screen.findByText('Post a');
    await click(screen.getByLabelText(/Unghost/));
    await screen.findByText('No ghosts here');
    await click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Post a')).toBeTruthy();
  });

  it('renders long lists a page at a time', async () => {
    for (let i = 0; i < 55; i++) await ghostify(draft(`p${i}`), i);
    await openGhostified();
    await screen.findByText('Post p54');
    expect(screen.queryByText('Post p4')).toBeNull();
    await click(screen.getByRole('button', { name: /Show more \(5 left\)/ }));
    expect(screen.getByText('Post p4')).toBeTruthy();
  });

  it('keeps the viewer open when its item leaves the list', async () => {
    await ghostify(draft('a'));
    await openGhostified();
    await click(await screen.findByRole('button', { name: 'Post a' }));
    const dialog = await screen.findByRole('dialog');
    await click(within(dialog).getByLabelText('Later'));
    await screen.findByText('No ghosts here');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});

describe('dashboard Queued', () => {
  const DAY = 86_400_000;
  const queue = async (id: string, at: number) => {
    const { setState } = await import('@/src/store/items');
    await ghostify(draft(id), 1);
    await setState(`dev.to:${id}`, 'queued', undefined, at);
  };
  const day = (name: string) => within(screen.getByRole('region', { name }));

  it('groups Queued by day, the latest first, and always shows Today', async () => {
    const now = Date.now();
    const old = new Date(2025, 0, 15, 12).getTime();
    await queue('y', now - DAY);
    await queue('o1', old);
    await queue('o2', old + 60_000);
    render(<Dashboard />);
    await screen.findByText('Post y');
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual([
      'Today',
      'Yesterday',
      'Wed, Jan 15, 2025',
    ]);
    expect(day('Today').getByText('Nothing queued today.')).toBeTruthy();
    expect(day('Yesterday').getByText('Post y')).toBeTruthy();
    const titles = day('Wed, Jan 15, 2025')
      .getAllByRole('article')
      .map((a) => a.querySelector('.min-w-0 > :first-child')?.textContent);
    expect(titles).toEqual(['Post o2', 'Post o1']);
    expect(tab(/Queued/).textContent).toContain('3');
  });

  it('queues a post from another tab under Today, and Queue is not offered again there', async () => {
    await ghostify(draft('a'));
    await openGhostified();
    const card = (await screen.findByText('Post a')).closest('article') as HTMLElement;
    await click(within(card).getByLabelText('Queue'));
    await vi.waitFor(() => expect(tab(/Queued/).textContent).toContain('1'));
    await click(tab(/Queued/));
    await vi.waitFor(() => expect(day('Today').getByText('Post a')).toBeTruthy());
    expect(screen.queryByText(/Nothing queued today/)).toBeNull();
    expect(day('Today').queryByLabelText('Queue')).toBeNull();
    expect((await db.items.get('dev.to:a'))?.queuedAt).toBeGreaterThan(0);
  });

  it('shows matches without days while searching', async () => {
    await queue('apple', Date.now());
    await queue('kiwi', Date.now());
    render(<Dashboard />);
    await screen.findByText('Post apple');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'kiwi' } });
    await vi.waitFor(() => expect(screen.queryByText('Post apple')).toBeNull());
    expect(screen.getByText('Post kiwi')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Today' })).toBeNull();
  });
});

describe('dashboard Later', () => {
  const later = async (n: number) => {
    const { setState } = await import('@/src/store/items');
    for (let i = 0; i < n; i++) {
      await ghostify(draft(`l${i}`), i);
      await setState(`dev.to:l${i}`, 'later');
    }
  };
  const titles = () =>
    screen
      .getAllByRole('article')
      .map((a) => a.querySelector('.min-w-0 > :first-child')?.textContent);

  it('keeps Later in its own order and moves items to the top or bottom', async () => {
    await later(3);
    render(<Dashboard />);
    await click(tab(/Later/));
    await screen.findByText('Post l2');
    expect(titles()).toEqual(['Post l0', 'Post l1', 'Post l2']);
    const last = screen.getByText('Post l2').closest('article') as HTMLElement;
    await click(within(last).getByLabelText('Move to top'));
    await vi.waitFor(() => expect(titles()).toEqual(['Post l2', 'Post l0', 'Post l1']));
    const first = screen.getByText('Post l2').closest('article') as HTMLElement;
    expect(within(first).queryByLabelText('Move to top')).toBeNull();
    await click(within(first).getByLabelText('Move to bottom'));
    await vi.waitFor(() => expect(titles()).toEqual(['Post l0', 'Post l1', 'Post l2']));
    expect(screen.getAllByLabelText(/^Move Post/)).toHaveLength(3);
  });
});

describe('dashboard bulk actions', () => {
  it('runs an action on the selection, with Undo', async () => {
    for (const id of ['a', 'b', 'c']) await ghostify(draft(id));
    await openGhostified();
    await screen.findByText('Post c');
    expect(screen.queryByRole('toolbar', { name: 'Selected items' })).toBeNull();
    await click(screen.getByLabelText('Select Post a'));
    const bar = screen.getByRole('toolbar', { name: 'Selected items' });
    expect(within(bar).getByText('1 selected')).toBeTruthy();
    await click(within(bar).getByRole('button', { name: 'Select all 3' }));
    expect(within(bar).getByText('3 selected')).toBeTruthy();
    await click(within(bar).getByRole('button', { name: /^Later$/ }));
    await screen.findByText('No ghosts here');
    await vi.waitFor(() => expect(tab(/Later/).textContent).toContain('3'));
    await click(screen.getByRole('button', { name: 'Undo' }));
    await screen.findByText('Post a');
    await vi.waitFor(async () =>
      expect(await db.items.where('state').equals('ghost').count()).toBe(3),
    );
  });

  it('unghostifies the selection, with Undo', async () => {
    for (const id of ['a', 'b']) await ghostify(draft(id));
    await openGhostified();
    await screen.findByText('Post b');
    await click(screen.getByLabelText('Select Post a'));
    await click(screen.getByLabelText('Select Post b'));
    const bar = screen.getByRole('toolbar', { name: 'Selected items' });
    await click(within(bar).getByRole('button', { name: /Unghostify/ }));
    await screen.findByText('No ghosts here');
    await click(screen.getByRole('button', { name: 'Undo' }));
    await screen.findByText('Post b');
    expect(await db.items.count()).toBe(2);
  });
});

describe('dashboard snooze', () => {
  it('snoozes an item until a chosen time', async () => {
    await ghostify(draft('a'));
    await openGhostified();
    await screen.findByText('Post a');
    await click(screen.getByLabelText('Snooze until…'));
    await click(screen.getByRole('menuitem', { name: /Tomorrow/ }));
    await screen.findByText('No ghosts here');
    expect((await db.items.get('dev.to:a'))?.state).toBe('snoozed');
    await click(tab(/Snoozed/));
    expect(await screen.findByText(/Shows again/)).toBeTruthy();
  });
});

describe('dashboard search and detail', () => {
  it('filters by keywords and site, and opens details', async () => {
    await ghostify(draft('a', { title: 'Rust ownership explained', author: 'Ada' }), 1);
    await ghostify(draft('b', { title: 'CSS grid tricks', host: 'css.test' }), 2);
    await openGhostified();
    await screen.findByText('CSS grid tricks');

    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'rust' } });
    await vi.waitFor(() => expect(screen.queryByText('CSS grid tricks')).toBeNull());
    expect(screen.getByText('Rust ownership explained')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search'), { target: { value: '' } });
    await screen.findByText('CSS grid tricks');
    fireEvent.change(screen.getByLabelText('Site'), { target: { value: 'css.test' } });
    await vi.waitFor(() => expect(screen.queryByText('Rust ownership explained')).toBeNull());

    await click(screen.getByLabelText('Show details'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Open original')).toBeTruthy();
    expect(within(dialog).getByLabelText('Open original in a new window')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('badges media items with their kind and duration and filters by kind', async () => {
    await ghostify(draft('p', { title: 'A text post' }), 1);
    await ghostify(
      draft('v', {
        title: 'A video',
        kind: 'video',
        media: { kind: 'video', provider: 'youtube', duration: 754 },
      }),
      2,
    );
    await openGhostified();
    await screen.findByText('A video');
    expect(screen.getByLabelText('Video')).toBeTruthy();
    expect(screen.getByText('12:34')).toBeTruthy();
    expect(screen.queryByLabelText('Post')).toBeNull();
    fireEvent.change(screen.getByLabelText('Kind'), { target: { value: 'video' } });
    await vi.waitFor(() => expect(screen.queryByText('A text post')).toBeNull());
    fireEvent.change(screen.getByLabelText('Kind'), { target: { value: 'post' } });
    await vi.waitFor(() => expect(screen.queryByText('A video')).toBeNull());
    expect(screen.getByText('A text post')).toBeTruthy();
  });
});

describe('dashboard sort', () => {
  const titles = () =>
    screen
      .getAllByRole('article')
      .map((a) => a.querySelector('.min-w-0 > :first-child')?.textContent);

  it('sorts by date and relevance, and shuffles', async () => {
    await ghostify(draft('a', { title: 'Rust tips' }), 1);
    await ghostify(draft('b', { title: 'Web news', excerpt: 'rust' }), 2);
    await openGhostified();
    await screen.findByText('Web news');
    expect(titles()).toEqual(['Web news', 'Rust tips']);

    fireEvent.change(screen.getByLabelText('Sort order'), { target: { value: 'asc' } });
    await vi.waitFor(() => expect(titles()).toEqual(['Rust tips', 'Web news']));

    fireEvent.change(screen.getByLabelText('Sort order'), { target: { value: 'desc' } });
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'relevance' } });
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'rust' } });
    await vi.waitFor(() => expect(titles()).toEqual(['Rust tips', 'Web news']));

    fireEvent.change(screen.getByLabelText('Sort order'), { target: { value: 'random' } });
    expect((screen.getByLabelText('Sort by') as HTMLSelectElement).disabled).toBe(true);
    expect(screen.getByLabelText('Shuffle again')).toBeTruthy();
  });

  it('saves the sort in settings and restores it', async () => {
    await ghostify(draft('a', { title: 'Rust tips' }), 1);
    await ghostify(draft('b', { title: 'Web news' }), 2);
    await openGhostified();
    await screen.findByText('Web news');
    fireEvent.change(screen.getByLabelText('Sort order'), { target: { value: 'asc' } });
    await vi.waitFor(async () => expect((await getSettings()).ui.sort.order).toBe('asc'));

    cleanup();
    await openGhostified();
    await screen.findByText('Web news');
    expect(titles()).toEqual(['Rust tips', 'Web news']);
    expect((screen.getByLabelText('Sort order') as HTMLSelectElement).value).toBe('asc');
  });
});

describe('dashboard tags', () => {
  it('shows summaries and filters by tag', async () => {
    const { updateItem } = await import('@/src/store/items');
    await ghostify(draft('a', { title: 'Rust' }), 1);
    await ghostify(draft('b', { title: 'CSS' }), 2);
    await updateItem('dev.to:a', { summary: 'All about Rust.', tags: ['rust', 'systems'] });
    await updateItem('dev.to:b', { tags: ['css'] });
    await openGhostified();
    expect(await screen.findByText('All about Rust.')).toBeTruthy();
    await click(screen.getByRole('button', { name: '#rust' }));
    await vi.waitFor(() => expect(screen.queryByText('CSS')).toBeNull());
    await click(screen.getByLabelText('Remove tag filter rust'));
    await screen.findByText('CSS');
  });
});

describe('dashboard excerpt', () => {
  it('opens details from the excerpt', async () => {
    await ghostify(draft('a', { excerpt: 'Click me' }));
    await openGhostified();
    await click(await screen.findByText('Click me'));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });
});

describe('dashboard semantic search', () => {
  it('ranks by meaning through the background when AI is on', async () => {
    const models = await import('@/src/ai/models');
    const { handlers } = await import('@/src/background/handlers');
    const { DEFAULT_SETTINGS, saveSettings, withDefaults } = await import('@/src/store/settings');
    const { embedModel, textModel } = await import('./mock-model');
    vi.spyOn(models, 'embeddingModel').mockReturnValue(
      embedModel((t) => [/rust|memory/i.test(t) ? 1 : 0, /css/i.test(t) ? 1 : 0, 0.1]),
    );
    vi.spyOn(models, 'languageModel').mockReturnValue(textModel('{"summary":"s","tags":[]}'));
    await saveSettings(
      withDefaults({ ai: { ...DEFAULT_SETTINGS.ai, ...OLLAMA_AI, enabled: true } }),
    );
    for (const [id, title] of [
      ['a', 'Rust ownership'],
      ['b', 'CSS grid'],
    ]) {
      await handlers.act({ draft: draft(id as string, { title }), actionId: 'bookmark-hide' });
    }
    await vi.waitFor(async () => expect(await db.embeddings.count()).toBe(2));
    await openGhostified();
    await click(tab(/Bookmarked/));
    await screen.findByText('CSS grid');
    await click(await screen.findByRole('button', { name: /Semantic/ }));
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'memory safety' } });
    // The search box is debounced; wait for the ranked list (Rust only).
    await vi.waitFor(() => {
      expect(screen.queryByText('CSS grid')).toBeNull();
      expect(screen.getByText('Rust ownership')).toBeTruthy();
    });
    vi.restoreAllMocks();
  });

  it('remembers the semantic toggle across reopening', async () => {
    const { DEFAULT_SETTINGS, saveSettings, withDefaults } = await import('@/src/store/settings');
    await saveSettings(
      withDefaults({ ai: { ...DEFAULT_SETTINGS.ai, ...OLLAMA_AI, enabled: true } }),
    );
    await openGhostified();
    await click(await screen.findByRole('button', { name: /Semantic/ }));
    await vi.waitFor(async () => expect((await getSettings()).ui.semantic).toBe(true));

    cleanup();
    await openGhostified();
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: /Semantic/ }).getAttribute('aria-pressed')).toBe(
        'true',
      ),
    );
  });
});

describe('dashboard auto items', () => {
  it('labels auto-ghostified items and rescues them', async () => {
    const { db: database } = await import('@/src/store/db');
    await ghostify(draft('a', { auto: { ruleId: 'r', criteria: 'crypto hype', confidence: 1 } }));
    await openGhostified();
    expect(await screen.findByText('Auto-ghostified: crypto hype')).toBeTruthy();
    await click(screen.getByLabelText(/Not this/));
    await screen.findByText('No ghosts here');
    expect(await database.kept.get('dev.to:a')).toBeTruthy();
  });
});
