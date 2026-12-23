import { permalinkId } from 'feedgrab';
import type { RuntimeApi } from '@/src/feed/api';
import { buttonInset, buttonSpot } from '@/src/feed/ghost-button';
import { setPicking } from '@/src/feed/picking';
import { startFeedRuntime } from '@/src/feed/runtime';
import { STRUCTURE_CHECK_MS } from '@/src/feed/structure-watch';
import { glyphSvg } from '@/src/look/button-look';
import { DEVTO_SITE } from '@/src/sites/defaults';
import { DEFAULT_ACTIONS, trayFor } from '@/src/store/actions';
import type { GhostDraft, GhostItem, ItemState } from '@/src/store/db';
import { art } from '@/src/store/glyph';
import { DEFAULT_SETTINGS } from '@/src/store/settings';
import { normalizeTabs, type TabSettings } from '@/src/store/tabs';
import { devtoDoc } from './devto-fixture';

/** Actions that leave the item on the site with their button pinned (as Bookmark Only). */
const PINNING = new Set(['bookmark-only']);

function fakeApi(initial: string[] = []) {
  const ghosted = new Set(initial);
  const pins = new Map<string, string>();
  const state = { ghostAll: false, lists: {} as Record<string, ItemState> };
  const drafts: GhostDraft[] = [];
  const acts: string[] = [];
  const autos: GhostDraft[] = [];
  const kept = new Set<string>();
  const unghosted = new Set<string>();
  const stored = (d: GhostDraft, extra: Partial<GhostItem> = {}) =>
    ({
      ...d,
      key: `${d.host}:${d.id}`,
      state: 'ghost',
      createdAt: 0,
      updatedAt: 0,
      ...extra,
    }) as GhostItem;
  const api: RuntimeApi = {
    isGhosted: async (_host, ids) => ({
      hidden: ids.filter((id) => state.ghostAll || ghosted.has(id)),
      pins: Object.fromEntries(
        ids.filter((id) => pins.has(id)).map((id) => [id, pins.get(id) as string]),
      ),
      states: Object.fromEntries(
        ids.flatMap((id) => (state.lists[id] ? [[id, state.lists[id]]] : [])),
      ),
    }),
    act: async (d, actionId) => {
      drafts.push(d);
      acts.push(actionId);
      const key = `${d.host}:${d.id}`;
      if (PINNING.has(actionId)) {
        if (pins.get(d.id) === actionId) {
          pins.delete(d.id);
          return { key, item: null, created: false };
        }
        pins.set(d.id, actionId);
        return { key, item: stored(d, { pin: actionId }), created: true };
      }
      pins.delete(d.id);
      ghosted.add(d.id);
      return { key, item: stored(d), created: true };
    },
    // Undo brings back what was unghostified, else removes what was ghostified.
    undoAction: vi.fn(async (key: string) => {
      const id = key.split(':')[1] as string;
      if (unghosted.delete(id)) ghosted.add(id);
      else ghosted.delete(id);
      return true;
    }),
    unghost: vi.fn(async (key: string) => {
      const id = key.split(':')[1] as string;
      if (ghosted.delete(id)) unghosted.add(id);
      return key;
    }),
    autoGhostify: async (d) => {
      if (kept.has(d.id)) return null;
      autos.push(d);
      ghosted.add(d.id);
      return stored(d);
    },
  };
  return { api, ghosted, pins, drafts, acts, state, autos, kept };
}

const stories = () => [...document.querySelectorAll<HTMLElement>('#substories > .crayons-story')];
const isHidden = (el: Element) => getComputedStyle(el).display === 'none';
/** The veil's boxes, one in a layer feedgrab puts inside each veiled item. */
const veilBoxes = () =>
  [...document.querySelectorAll('[data-ghostify-veil]')].flatMap((h) => [
    ...(h.shadowRoot?.querySelectorAll('.hl.ghost') ?? []),
  ]);
const button = () =>
  document.querySelector('[data-ghostify]')?.shadowRoot?.querySelector('.btn') as HTMLButtonElement;
const start = (api: RuntimeApi, url = 'https://dev.to/', tabs?: TabSettings) =>
  startFeedRuntime({ doc: document, url, sites: [DEVTO_SITE], api, tabs });

/** The feedgrab id the runtime uses for an element, found by ghostifying through the button. */
async function ghostViaButton(el: Element) {
  el.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
  button().click();
  // Wait out the mist-and-lift animation before the next interaction.
  await vi.waitFor(() => expect(button().classList.contains('out')).toBe(false));
}

describe('feed runtime', () => {
  beforeEach(() => devtoDoc());
  afterEach(() => setPicking(document, false));

  it('is inactive on pages without a profile', () => {
    expect(start(fakeApi().api, 'https://dev.to/someone/post-1').active).toBe(false);
  });

  it('ghostifies via the button, hides the item and undoes', async () => {
    const { api, drafts, acts } = fakeApi();
    const rt = start(api);
    expect(rt.active).toBe(true);
    await vi.waitFor(() => expect(stories().length).toBe(3));
    const [first] = stories() as [HTMLElement];
    await vi.waitFor(async () => {
      await ghostViaButton(first);
      expect(drafts).toHaveLength(1);
    });
    expect(drafts[0]).toMatchObject({ host: 'dev.to', siteId: 'devto', view: 'loggedOut' });
    expect(acts).toEqual(['ghostify']);
    expect(drafts[0]?.url).toMatch(/^https:\/\/dev\.to\//);
    await vi.waitFor(() => expect(isHidden(first)).toBe(true));
    const undo = document
      .querySelector('[data-ghostify]')
      ?.shadowRoot?.querySelector('.toast button') as HTMLButtonElement;
    undo.click();
    expect(isHidden(first)).toBe(false);
    expect(api.undoAction).toHaveBeenCalledWith(`dev.to:${drafts[0]?.id}`);
    rt.dispose();
    expect(document.querySelector('[data-ghostify]')).toBeNull();
  });

  it('drops the site’s ignored query parameters from post links and saves the feed id', async () => {
    for (const a of stories()[0]?.querySelectorAll('a') ?? [])
      if (a.href.startsWith('https://dev.to/')) a.href = `${a.href}?pp=x&q=1`;
    const { api, drafts } = fakeApi();
    const rt = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [{ ...DEVTO_SITE, ignoreParams: ['pp'] }],
      api,
    });
    await vi.waitFor(async () => {
      await ghostViaButton(stories()[0] as HTMLElement);
      expect(drafts).toHaveLength(1);
    });
    expect(drafts[0]?.url).toMatch(/\?q=1$/);
    expect(drafts[0]?.id).toBe(permalinkId(drafts[0]?.url ?? ''));
    expect(drafts[0]?.feedId).toBe(DEVTO_SITE.profiles[0]?.profile.feeds[0]?.id);
    rt.dispose();
  });

  it('tracks stories that infinite scroll appends inside nested paged-stories wrappers', async () => {
    const { api, drafts } = fakeApi();
    const rt = start(api);
    // dev.to appends each new page inside the previous page's wrapper.
    let parent = document.querySelector('#substories') as Element;
    let story: HTMLElement | undefined;
    for (let depth = 1; depth <= 3; depth++) {
      const page = document.createElement('div');
      page.className = 'paged-stories';
      story = document.createElement('article');
      story.className = 'crayons-story';
      story.innerHTML = (stories()[2] as HTMLElement).innerHTML;
      for (const a of story.querySelectorAll('a'))
        a.href = `https://dev.to/someone/paged-post-${depth}`;
      page.append(story);
      parent.append(page);
      parent = page;
    }
    if (!story) throw new Error('no story');
    await vi.waitFor(async () => {
      await ghostViaButton(story);
      expect(drafts).toHaveLength(1);
    });
    expect(drafts[0]?.url).toBe('https://dev.to/someone/paged-post-3');
    await vi.waitFor(() => expect(isHidden(story)).toBe(true));
    rt.dispose();
  });

  it('hides already-ghosted items on load and when new ones are added', async () => {
    // Learn the ids of the stories from a first run.
    const first = fakeApi();
    const rt1 = start(first.api);
    for (const s of stories()) {
      await vi.waitFor(async () => {
        const n = first.drafts.length;
        await ghostViaButton(s);
        expect(first.drafts.length).toBe(n + 1);
      });
    }
    rt1.dispose();
    const ids = first.drafts.map((d) => d.id);
    expect(new Set(ids).size).toBe(3);

    devtoDoc();
    const second = fakeApi([ids[0] as string]);
    const rt2 = start(second.api);
    await vi.waitFor(() => expect(isHidden(stories()[0] as Element)).toBe(true));
    expect(isHidden(stories()[1] as Element)).toBe(false);

    // Re-render: a story ghosted elsewhere re-mounts as a new node.
    const clone = stories()[1]?.cloneNode(true) as HTMLElement;
    stories()[1]?.remove();
    second.ghosted.add(ids[1] as string);
    document.querySelector('#substories')?.append(clone);
    await vi.waitFor(() => expect(isHidden(clone)).toBe(true));

    // Infinite scroll: a brand-new story that is ghosted gets hidden too.
    const fresh = stories()[2]?.cloneNode(true) as HTMLElement;
    for (const a of fresh.querySelectorAll('a')) a.href = 'https://dev.to/someone/new-post-123';
    second.state.ghostAll = true;
    document.querySelector('#substories')?.append(fresh);
    await vi.waitFor(() => expect(isHidden(fresh)).toBe(true));
    rt2.dispose();
  });

  it('restores hidden items on dispose when the page leaves the feed', async () => {
    const first = fakeApi();
    const rt1 = start(first.api);
    await vi.waitFor(async () => {
      await ghostViaButton(stories()[0] as Element);
      expect(first.drafts.length).toBe(1);
    });
    rt1.dispose();
    devtoDoc();
    const api = fakeApi([first.drafts[0]?.id as string]);
    const rt = start(api.api);
    const el = stories()[0] as Element;
    await vi.waitFor(() => expect(isHidden(el)).toBe(true));
    rt.dispose({ restore: true });
    expect(isHidden(el)).toBe(false);
  });

  it('asks again when the background briefly fails to say what is hidden', async () => {
    const first = fakeApi();
    const rt1 = start(first.api);
    await vi.waitFor(async () => {
      await ghostViaButton(stories()[0] as Element);
      expect(first.drafts.length).toBe(1);
    });
    rt1.dispose();
    devtoDoc();
    const api = fakeApi([first.drafts[0]?.id as string]);
    const real = api.api.isGhosted;
    let fails = 1;
    api.api.isGhosted = (...a) => (fails-- > 0 ? Promise.reject(new Error('gone')) : real(...a));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const rt = start(api.api);
    await vi.waitFor(() => expect(isHidden(stories()[0] as Element)).toBe(true), { timeout: 2000 });
    warn.mockRestore();
    rt.dispose();
  });

  it('shows ghostified items under a labelled veil while the picker runs', async () => {
    const { api, state } = fakeApi();
    state.ghostAll = true;
    const rt = start(api);
    await vi.waitFor(() => expect(stories().every(isHidden)).toBe(true));
    const veil = () => veilBoxes();

    setPicking(document, true);
    expect(stories().some(isHidden)).toBe(false);
    expect(veil()?.length).toBeGreaterThanOrEqual(stories().length);
    expect(veil()?.[0]?.textContent).toBe('Ghostified');
    stories()[0]
      ?.querySelector('h2')
      ?.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(button().classList.contains('on')).toBe(false);

    setPicking(document, false);
    expect(stories().every(isHidden)).toBe(true);
    expect(document.querySelector('[data-ghostify-veil]')).toBeNull();
    rt.dispose();
  });

  it('labels each veiled item with its list', async () => {
    const { api, state } = fakeApi();
    state.ghostAll = true;
    // The first story seen is in Later; the rest are Ghostified.
    // Later has a name of the user's own.
    const tabs = normalizeTabs({ list: [{ id: 'later', label: 'Read later' }] });
    const rt = start(
      {
        ...api,
        isGhosted: async (host, ids) => {
          if (ids[0] && !Object.keys(state.lists).length) state.lists[ids[0]] = 'later';
          return api.isGhosted(host, ids);
        },
      },
      undefined,
      tabs,
    );
    await vi.waitFor(() => expect(stories().every(isHidden)).toBe(true));
    setPicking(document, true);
    const labels = veilBoxes().map((b) => b.querySelector('.hl-label')?.textContent);
    expect(labels.filter((l) => l === 'Read later')).toHaveLength(1);
    expect(labels.filter((l) => l === 'Ghostified')).toHaveLength(labels.length - 1);
    setPicking(document, false);
    rt.dispose();
  });

  it('shows hidden items blurred under the veil, and hides them again', async () => {
    const { api, drafts } = fakeApi();
    // The first story seen is hidden (Ghostified); the rest stay.
    let first: string | undefined;
    const rt = start({
      ...api,
      isGhosted: async (host, ids) => {
        first ??= ids[0];
        const s = await api.isGhosted(host, ids);
        return { ...s, hidden: ids.filter((id) => id === first || s.hidden.includes(id)) };
      },
    });
    const [a, b] = stories() as [HTMLElement, HTMLElement];
    await vi.waitFor(() => expect(isHidden(a)).toBe(true));
    const veils = () => veilBoxes();

    rt.setHiddenView('blurred');
    expect(isHidden(a)).toBe(false);
    expect(veils()).toHaveLength(1);
    // The veil lives inside the item, so it scrolls with it and stays under the site's header.
    expect(a.lastElementChild?.hasAttribute('data-ghostify-veil')).toBe(true);
    // The button skips the veiled item but works on the others.
    a.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(button().classList.contains('on')).toBe(false);
    b.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(button().classList.contains('on')).toBe(true);
    button().click();
    // Ghostified while showing: it stays on the page, veiled.
    await vi.waitFor(() => expect(drafts).toHaveLength(1));
    await vi.waitFor(() => expect(veils()).toHaveLength(2));
    expect(isHidden(b)).toBe(false);

    rt.setHiddenView('hidden');
    expect(isHidden(a)).toBe(true);
    expect(isHidden(b)).toBe(true);
    expect(document.querySelector('[data-ghostify-veil]')).toBeNull();
    rt.dispose();
  });

  it('draws each feed’s own veil, by feed name, else the site’s', async () => {
    const { api, state } = fakeApi();
    state.ghostAll = true;
    document.body.style.backgroundColor = 'rgb(15, 15, 15)';
    const veiled = async (url: string) => {
      const rt = startFeedRuntime({
        doc: document,
        url,
        sites: [DEVTO_SITE],
        api,
        hiddenView: 'blurred',
        look: { veil: { ...DEFAULT_SETTINGS.ui.veilStyle, mode: 'media' } },
        feedLooks: { 'home-feed-1': { veil: { ...DEFAULT_SETTINGS.ui.veilStyle, mode: 'deep' } } },
      });
      await vi.waitFor(() => expect(veilBoxes().length).toBeGreaterThan(0));
      const backed = stories().map((el) => el.style.backgroundColor === 'rgb(15, 15, 15)');
      const media = stories().map((el) => el.hasAttribute('data-feedgrab-media'));
      rt.dispose();
      return { backed: new Set(backed), media: new Set(media) };
    };
    expect(await veiled('https://dev.to/')).toEqual({
      backed: new Set([true]),
      media: new Set([false]),
    });
    // The feed of another page has the same selectors and feedgrab id, but its own name.
    expect(await veiled('https://dev.to/latest')).toEqual({
      backed: new Set([false]),
      media: new Set([true]),
    });
    document.body.removeAttribute('style');
  });

  it('gives veiled items an undo button at the ghost button spot while blurred', async () => {
    const { api, ghosted, state } = fakeApi();
    // The first story seen is in Later.
    const rt = start({
      ...api,
      isGhosted: async (host, ids) => {
        if (!ghosted.size && ids[0]) {
          ghosted.add(ids[0]);
          state.lists[ids[0]] = 'later';
        }
        return api.isGhosted(host, ids);
      },
    });
    const [a, b] = stories() as [HTMLElement, HTMLElement];
    await vi.waitFor(() => expect(isHidden(a)).toBe(true));
    // The undo button lives in the veil's own layer inside the item.
    const undo = () =>
      document
        .querySelector('[data-ghostify-veil]')
        ?.shadowRoot?.querySelector<HTMLElement>('.slot');
    const pinRoot = () => document.querySelector('[data-ghostify-pins]')?.shadowRoot;
    const veils = () => veilBoxes();

    rt.setHiddenView('blurred');
    expect(veils()).toHaveLength(1);
    expect(undo()?.textContent).toBe('Later');
    // The undo button names the list; the veil draws no second label under it.
    expect(veils()[0]?.querySelector('.hl-label')).toBeNull();
    expect(undo()?.classList.contains('show')).toBe(true);
    expect(undo()?.parentNode?.querySelector('.hl.ghost')).toBeTruthy();
    for (const [side, v] of Object.entries(buttonInset(DEFAULT_SETTINGS.ui.ghostButton)))
      expect(undo()?.style.getPropertyValue(side)).toBe(v);
    // No page-level pin for it any more.
    expect(pinRoot()?.querySelector('.slot')).toBeFalsy();
    // No ghost button on it; still on the others.
    a.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(button().classList.contains('on')).toBe(false);

    // A click unghostifies: a plain post with the ghost button again, and Undo.
    const [id] = [...ghosted];
    // A press doesn't reach the site's own handlers (e.g. a card link).
    const siteDown = vi.fn();
    a.addEventListener('pointerdown', siteDown);
    undo()
      ?.querySelector('button')
      ?.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    expect(siteDown).not.toHaveBeenCalled();
    undo()?.querySelector('button')?.click();
    await vi.waitFor(() => expect(api.unghost).toHaveBeenCalledWith(`dev.to:${id}`));
    expect(isHidden(a)).toBe(false);
    expect(veils()).toHaveLength(0);
    expect(undo()).toBeFalsy();
    a.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(button().classList.contains('on')).toBe(true);
    const toast = () =>
      document.querySelector('[data-ghostify]')?.shadowRoot?.querySelector<HTMLElement>('.toast');
    expect(toast()?.textContent).toContain('Unghostified');
    toast()?.querySelector('button')?.click();
    await vi.waitFor(() => expect(veils()).toHaveLength(1));
    expect(undo()?.textContent).toBe('Later');

    // Off: hidden again, without undo buttons; b was never touched.
    rt.setHiddenView('hidden');
    expect(isHidden(a)).toBe(true);
    expect(undo()).toBeFalsy();
    expect(isHidden(b)).toBe(false);
    rt.dispose();
  });

  it('starts with hidden items blurred when that is the view', async () => {
    const { api, state } = fakeApi();
    state.ghostAll = true;
    const rt = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [DEVTO_SITE],
      api,
      hiddenView: 'blurred',
    });
    await vi.waitFor(() => expect(veilBoxes().length).toBeGreaterThanOrEqual(stories().length));
    expect(stories().some(isHidden)).toBe(false);
    rt.dispose();
  });

  it('shows hidden items in full with only their undo glyph, and switches views in place', async () => {
    const { api, ghosted, state } = fakeApi();
    // The first story seen is in Later.
    const rt = start({
      ...api,
      isGhosted: async (host, ids) => {
        if (!ghosted.size && ids[0]) {
          ghosted.add(ids[0]);
          state.lists[ids[0]] = 'later';
        }
        return api.isGhosted(host, ids);
      },
    });
    const [a] = stories() as [HTMLElement];
    await vi.waitFor(() => expect(isHidden(a)).toBe(true));
    const layer = () => a.querySelector<HTMLElement>('[data-ghostify-veil]');
    const undo = () => layer()?.shadowRoot?.querySelector<HTMLElement>('.slot');

    rt.setHiddenView('shown');
    expect(isHidden(a)).toBe(false);
    // No blurred box or label: the post shows in full and takes the pointer.
    expect(veilBoxes()).toHaveLength(0);
    expect(layer()?.style.pointerEvents).toBe('none');
    expect(undo()?.classList.contains('nolabels')).toBe(true);
    expect(undo()?.querySelector('button')?.getAttribute('aria-label')).toBe(
      'Later: click to undo',
    );
    // The picker still veils it, labelled; closing it goes back to the bare view.
    setPicking(document, true);
    expect(veilBoxes()[0]?.querySelector('.hl-label')?.textContent).toBe('Later');
    expect(undo()).toBeFalsy();
    setPicking(document, false);
    expect(veilBoxes()).toHaveLength(0);
    expect(undo()).toBeTruthy();

    // Blurred redraws the same item in place.
    const host = layer();
    rt.setHiddenView('blurred');
    expect(layer()).toBe(host);
    expect(veilBoxes()).toHaveLength(1);
    expect(undo()?.classList.contains('nolabels')).toBe(false);
    rt.setHiddenView('shown');
    expect(veilBoxes()).toHaveLength(0);

    // Its glyph unghostifies it.
    const [id] = [...ghosted];
    undo()?.querySelector('button')?.click();
    await vi.waitFor(() => expect(api.unghost).toHaveBeenCalledWith(`dev.to:${id}`));
    expect(layer()).toBeNull();
    expect(isHidden(a)).toBe(false);

    rt.setHiddenView('hidden');
    expect(isHidden(a)).toBe(false);
    rt.dispose();
  });

  it('starts with hidden items in full when that is the view', async () => {
    const { api, state } = fakeApi();
    state.ghostAll = true;
    const rt = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [DEVTO_SITE],
      api,
      hiddenView: 'shown',
    });
    const layers = () => document.querySelectorAll('[data-ghostify-veil]');
    await vi.waitFor(() => expect(layers().length).toBeGreaterThanOrEqual(stories().length));
    expect(stories().some(isHidden)).toBe(false);
    expect(veilBoxes()).toHaveLength(0);
    rt.dispose();
  });

  it('starts veiled when the picker is already open', async () => {
    const { api, state } = fakeApi();
    state.ghostAll = true;
    setPicking(document, true);
    const rt = start(api);
    await vi.waitFor(() => expect(veilBoxes().length).toBeGreaterThanOrEqual(stories().length));
    expect(stories().some(isHidden)).toBe(false);
    setPicking(document, false);
    expect(stories().every(isHidden)).toBe(true);
    rt.dispose();
  });

  it('asks for a reload when the extension context is invalidated', async () => {
    const { api } = fakeApi();
    api.act = async () => {
      throw new Error('Extension context invalidated.');
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const rt = start(api);
    const [first] = stories() as [HTMLElement];
    const toast = () =>
      document.querySelector('[data-ghostify]')?.shadowRoot?.querySelector('.toast');
    await vi.waitFor(async () => {
      await ghostViaButton(first);
      expect(toast()?.textContent).toMatch(/Reload this page/);
    });
    expect(isHidden(first)).toBe(false);
    expect(warn).not.toHaveBeenCalled();
    first.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(button().classList.contains('on')).toBe(false);
    warn.mockRestore();
    rt.dispose();
  });

  it('hides the button and asks for a reload once the extension is gone', async () => {
    let alive = true;
    const rt = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [DEVTO_SITE],
      api: fakeApi().api,
      alive: () => alive,
    });
    const h2 = (stories()[0] as HTMLElement).querySelector('h2') as Element;
    const over = () => h2.dispatchEvent(new Event('pointerover', { bubbles: true }));
    await vi.waitFor(() => {
      over();
      expect(button().classList.contains('on')).toBe(true);
    });
    alive = false;
    over();
    expect(button().classList.contains('on')).toBe(false);
    const root = document.querySelector('[data-ghostify]')?.shadowRoot;
    expect(root?.querySelector('.toast')?.textContent).toMatch(/Reload this page/);
    rt.dispose();
  });
});

describe('post structure', () => {
  beforeEach(() => devtoDoc());
  afterEach(() => vi.useRealTimers());

  /** dev.to with every feed requiring `css`. */
  const shaped = (css: string) => ({
    ...DEVTO_SITE,
    profiles: DEVTO_SITE.profiles.map((e) => ({
      ...e,
      profile: {
        ...e.profile,
        feeds: e.profile.feeds.map((f) => ({
          ...f,
          structure: {
            parts: [{ selector: { type: 'css' as const, value: css }, required: true }],
          },
        })),
      },
    })),
  });
  const run = (site = shaped('h2.ok')) =>
    startFeedRuntime({ doc: document, url: 'https://dev.to/', sites: [site], api: fakeApi().api });
  const toast = () =>
    document.querySelector('[data-ghostify]')?.shadowRoot?.querySelector('.toast')?.textContent;

  it('offers the button only on items with every required part', async () => {
    const [ad, post] = stories() as [HTMLElement, HTMLElement];
    for (const s of stories().slice(1)) s.querySelector('h2')?.classList.add('ok');
    const rt = run();
    const over = (el: HTMLElement) =>
      el.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
    await vi.waitFor(() => {
      over(post);
      expect(button().classList.contains('on')).toBe(true);
    });
    over(ad);
    expect(button().classList.contains('on')).toBe(false);
    rt.dispose();
  });

  it('warns once when no item has the saved structure', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const rt = run(shaped('.nope'));
    vi.advanceTimersByTime(STRUCTURE_CHECK_MS);
    expect(toast()).toMatch(/no post here has every required part/);
    rt.dispose();

    const ok = run(shaped('h2'));
    vi.advanceTimersByTime(STRUCTURE_CHECK_MS);
    expect(toast()).toBeUndefined();
    ok.dispose();
  });
});

describe('login views', () => {
  const loggedOutOnly = {
    ...DEVTO_SITE,
    profiles: DEVTO_SITE.profiles.filter((e) => e.view === 'loggedOut'),
  };
  const setLoggedIn = (on: boolean) => {
    if (!on) return document.querySelector('#nav-profile-image')?.remove();
    const img = document.createElement('img');
    img.id = 'nav-profile-image';
    document.body.prepend(img);
  };

  it('picks the profile for the current view and reports view changes', async () => {
    devtoDoc();
    const onViewChange = vi.fn();
    const rt = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [loggedOutOnly],
      api: fakeApi().api,
      onViewChange,
    });
    expect(rt.active).toBe(true);
    setLoggedIn(true);
    await vi.waitFor(() => expect(onViewChange).toHaveBeenCalledTimes(1));
    rt.dispose();

    // Logged in without a logged-in profile: inactive, but still watches for a change back.
    const onBack = vi.fn();
    const rt2 = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [loggedOutOnly],
      api: fakeApi().api,
      onViewChange: onBack,
    });
    expect(rt2.active).toBe(false);
    setLoggedIn(false);
    await vi.waitFor(() => expect(onBack).toHaveBeenCalled());
    rt2.dispose();
  });

  it('tracks logged-in dev.to articles, including nested paged-stories', async () => {
    const template = (devtoDoc().querySelector('#substories > .crayons-story') as HTMLElement)
      .innerHTML;
    document.body.innerHTML = '<div id="rendered-article-feed"></div>';
    setLoggedIn(true);
    let parent = document.querySelector('#rendered-article-feed') as Element;
    let story: HTMLElement | undefined;
    for (let depth = 0; depth <= 2; depth++) {
      story = document.createElement('article');
      story.className = 'crayons-story';
      story.innerHTML = template;
      for (const a of story.querySelectorAll('a')) a.href = `https://dev.to/me/in-post-${depth}`;
      parent.append(story);
      const page = document.createElement('div');
      page.className = 'paged-stories';
      parent.append(page);
      parent = page;
    }
    if (!story) throw new Error('no story');
    const { api, drafts } = fakeApi();
    const rt = start(api);
    expect(rt.active).toBe(true);
    await vi.waitFor(async () => {
      await ghostViaButton(story);
      expect(drafts).toHaveLength(1);
    });
    expect(drafts[0]).toMatchObject({ url: 'https://dev.to/me/in-post-2', view: 'loggedIn' });
    rt.dispose();
  });
});

describe('tray actions and pins', () => {
  beforeEach(() => devtoDoc());
  const pinRoot = () => document.querySelector('[data-ghostify-pins]')?.shadowRoot;
  const pinButtons = () => [...(pinRoot()?.querySelectorAll<HTMLButtonElement>('.gb') ?? [])];
  const startWithTray = (api: RuntimeApi) =>
    startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [DEVTO_SITE],
      api,
      actions: DEFAULT_ACTIONS.list,
      look: {
        tray: trayFor({ ...DEFAULT_ACTIONS, tray: ['bookmark-hide', 'bookmark-only', 'later'] }),
      },
      longPressMs: 10,
    });
  const hover = (el: Element) =>
    vi.waitFor(() => {
      el.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
      expect(button().classList.contains('on')).toBe(true);
    });
  const trayItem = (label: string) =>
    document
      .querySelector('[data-ghostify]')
      ?.shadowRoot?.querySelector(`.tray [aria-label="${label}"]`) as HTMLButtonElement;

  it('shows each tray action’s glyph', async () => {
    const { api } = fakeApi();
    const rt = startWithTray(api);
    await hover(stories()[0] as HTMLElement);
    const html = (markup: string) => {
      const d = document.createElement('div');
      d.innerHTML = markup;
      return d.innerHTML;
    };
    expect(trayItem('Bookmark').innerHTML).toBe(html(glyphSvg(art('bookmark'))));
    expect(trayItem('Bookmark only').innerHTML).toBe(html(glyphSvg(art('bookmark-eye'))));
    expect(trayItem('Later').innerHTML).toBe(html(glyphSvg(art('later'))));
    rt.dispose();
  });

  it('shows a feed’s own look, labels and tray on its items, pins and undo buttons', async () => {
    const own = {
      placement: { corner: 'bottom-left', vertical: 4, horizontal: 12 } as const,
      style: { ...DEFAULT_SETTINGS.ui.buttonStyle, size: 50 },
      label: { ...DEFAULT_SETTINGS.ui.labelStyle, size: 17 },
      tray: trayFor({ ...DEFAULT_ACTIONS, tray: ['bookmark-only'] }),
    };
    const seen = async (url: string) => {
      devtoDoc();
      const { api } = fakeApi();
      const rt = startFeedRuntime({
        doc: document,
        url,
        sites: [DEVTO_SITE],
        api,
        actions: DEFAULT_ACTIONS.list,
        look: { tray: trayFor({ ...DEFAULT_ACTIONS, tray: ['later', 'bookmark-only'] }) },
        feedLooks: { 'home-feed-1': own },
      });
      const [first, second] = stories() as [HTMLElement, HTMLElement];
      for (const el of [first, second])
        el.getBoundingClientRect = () => new DOMRect(10, 100, 400, 200);
      await hover(first);
      const root = document.querySelector('[data-ghostify]')?.shadowRoot;
      const vars = (el?: HTMLElement | null) => [
        el?.style.getPropertyValue('--gb-size'),
        el?.style.getPropertyValue('--lb-size'),
        el?.style.left,
      ];
      const offered = [...(root?.querySelectorAll('.tray .gb') ?? [])].map((b) =>
        b.getAttribute('aria-label'),
      );
      const left = button().style.left;
      button().dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      trayItem('Bookmark only').click();
      await vi.waitFor(() => expect(pinButtons()).toHaveLength(1));
      const pin = vars(pinRoot()?.querySelector<HTMLElement>('.slot'));
      await vi.waitFor(() => expect(button().classList.contains('on')).toBe(false));
      await hover(second);
      button().click();
      await vi.waitFor(() => expect(isHidden(second)).toBe(true));
      rt.setHiddenView('blurred');
      const undo = second
        .querySelector('[data-ghostify-veil]')
        ?.shadowRoot?.querySelector<HTMLElement>('.slot');
      const undoAt = [undo?.style.getPropertyValue('--gb-size'), undo?.style.bottom];
      rt.dispose();
      return { offered, left, pin, undoAt };
    };
    expect(await seen('https://dev.to/')).toEqual({
      offered: ['Bookmark only'],
      left: '22px',
      pin: ['50px', '17px', '22px'],
      undoAt: ['50px', '4px'],
    });
    // Another page's feed has the same selectors and feedgrab id, but its own name.
    const size = `${DEFAULT_SETTINGS.ui.labelStyle.size}px`;
    expect(await seen('https://dev.to/latest')).toEqual({
      offered: ['Later', 'Bookmark only'],
      left: '366px',
      pin: ['36px', size, '366px'],
      undoAt: ['36px', ''],
    });
  });

  it('runs a tray action that hides the item', async () => {
    const { api, acts } = fakeApi();
    const rt = startWithTray(api);
    const [first] = stories() as [HTMLElement];
    await vi.waitFor(() => {
      first.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
      expect(button().classList.contains('on')).toBe(true);
    });
    button().dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    trayItem('Later').click();
    await vi.waitFor(() => expect(isHidden(first)).toBe(true));
    expect(acts).toEqual(['later']);
    rt.dispose();
  });

  it('pins Bookmark only on the item, and clicking the pin removes the bookmark', async () => {
    const { api, acts, pins } = fakeApi();
    const rt = startWithTray(api);
    const [first] = stories() as [HTMLElement];
    const rect = new DOMRect(10, 100, 400, 200);
    first.getBoundingClientRect = () => rect;
    await vi.waitFor(() => {
      first.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
      expect(button().classList.contains('on')).toBe(true);
    });
    button().dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    trayItem('Bookmark only').click();
    await vi.waitFor(() => expect(pinButtons()).toHaveLength(1));
    expect(isHidden(first)).toBe(false);
    expect(pinRoot()?.querySelector('.lbl')?.textContent).toBe('Bookmark only');
    const html = document.createElement('div');
    html.innerHTML = glyphSvg(art('bookmark-eye'));
    expect(pinButtons()[0]?.innerHTML).toBe(html.innerHTML);
    // At the ghost button's own spot, which shows no ghost button on the pinned item.
    const slot = pinRoot()?.querySelector<HTMLElement>('.slot');
    const spot = buttonSpot(rect, DEFAULT_SETTINGS.ui.ghostButton, 36);
    expect(slot?.style.left).toBe(`${spot.left}px`);
    expect(slot?.style.top).toBe(`${spot.top}px`);
    // Scrolled under the site's header, the pin hides with its item.
    const header = document.createElement('header');
    let hits: Element[] = [header, first];
    Object.assign(document, { elementsFromPoint: () => hits });
    document.dispatchEvent(new Event('scroll'));
    await vi.waitFor(() => expect(slot?.classList.contains('off')).toBe(true));
    hits = [first];
    document.dispatchEvent(new Event('scroll'));
    await vi.waitFor(() => expect(slot?.classList.contains('off')).toBe(false));
    Reflect.deleteProperty(document, 'elementsFromPoint');
    document.body.dispatchEvent(new Event('pointerover', { bubbles: true }));
    first.querySelector('h2')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(button().classList.contains('on')).toBe(false);
    pinButtons()[0]?.click();
    await vi.waitFor(() => expect(pinButtons()).toHaveLength(0));
    expect(acts).toEqual(['bookmark-only', 'bookmark-only']);
    expect(pins.size).toBe(0);
    expect(isHidden(first)).toBe(false);
    rt.dispose();
    expect(pinRoot()).toBeUndefined();
  });

  it('shows pins of items bookmarked earlier, and hides them while the picker runs', async () => {
    const { api, pins } = fakeApi();
    // The fake API knows ids only once an item was seen; pin the first story's id.
    const probe = fakeApi();
    const rt1 = startWithTray(probe.api);
    const [first] = stories() as [HTMLElement];
    await vi.waitFor(async () => {
      await ghostViaButton(first);
      expect(probe.drafts).toHaveLength(1);
    });
    rt1.dispose();
    devtoDoc();
    pins.set(probe.drafts[0]?.id as string, 'bookmark-only');
    const rt = startWithTray(api);
    await vi.waitFor(() => expect(pinButtons()).toHaveLength(1));
    setPicking(document, true);
    expect(document.querySelector('[data-ghostify-pins]')?.classList.contains('hidden')).toBe(true);
    setPicking(document, false);
    rt.dispose();
  });
});

describe('auto-ghostify rules', () => {
  const rules = [{ id: 'r1', criteria: 'posts about JavaScript', enabled: true }];
  const site = { ...DEVTO_SITE, rules };
  /** Fake decision backend: JavaScript stories match the first criterion. */
  const llm = vi.fn(async (req: { task: string; items?: { id: string; text: string }[] }) => ({
    results: (req.items ?? []).map((i) =>
      /javascript/i.test(i.text)
        ? { id: i.id, exclude: true, criteriaIndex: 0, confidence: 0.9 }
        : { id: i.id, exclude: false, confidence: 0.9 },
    ),
  }));
  const jsStory = () =>
    stories().find((s) => /javascript/i.test(s.textContent ?? '')) as HTMLElement;

  beforeEach(() => {
    devtoDoc();
    llm.mockClear();
  });

  it('auto-ghostifies matching items with the rule recorded', async () => {
    expect(jsStory()).toBeTruthy();
    const { api, autos } = fakeApi();
    const rt = startFeedRuntime({ doc: document, url: 'https://dev.to/', sites: [site], api, llm });
    await vi.waitFor(() => expect(autos.length).toBeGreaterThan(0), { timeout: 3000 });
    expect(autos[0]?.auto).toEqual({
      ruleId: 'r1',
      criteria: 'posts about JavaScript',
      confidence: 0.9,
    });
    await vi.waitFor(() => expect(isHidden(jsStory())).toBe(true));
    const others = stories().filter((s) => !/javascript/i.test(s.textContent ?? ''));
    expect(others.some((s) => !isHidden(s))).toBe(true);
    rt.dispose();
  });

  it('keeps rescued items and ignores rules without an LLM', async () => {
    const first = fakeApi();
    const rt1 = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [site],
      api: first.api,
      llm,
    });
    await vi.waitFor(() => expect(first.autos.length).toBeGreaterThan(0), { timeout: 3000 });
    rt1.dispose();

    devtoDoc();
    const second = fakeApi();
    for (const a of first.autos) second.kept.add(a.id);
    const rt2 = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [site],
      api: second.api,
      llm,
    });
    await vi.waitFor(() => expect(llm).toHaveBeenCalledTimes(2), { timeout: 3000 });
    await new Promise((r) => setTimeout(r, 50));
    expect(second.autos).toEqual([]);
    expect(isHidden(jsStory())).toBe(false);
    rt2.dispose();

    devtoDoc();
    llm.mockClear();
    const third = fakeApi();
    const rt3 = startFeedRuntime({
      doc: document,
      url: 'https://dev.to/',
      sites: [site],
      api: third.api,
    });
    await new Promise((r) => setTimeout(r, 300));
    expect(llm).not.toHaveBeenCalled();
    expect(third.autos).toEqual([]);
    rt3.dispose();
  });
});
