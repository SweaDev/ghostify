import {
  type FeedItem,
  type LlmBackend,
  openFeed,
  type RemovalHandle,
  removeItem,
  type SiteProfile,
} from 'feedgrab';
import { withSiteParams } from '../sites/links';
import { detectView, resolveProfile, type Site, type SiteRule, siteForUrl } from '../sites/model';
import { hasRequired, offStructure } from '../sites/structure';
import { GHOSTIFY, hidesItem, type TopAction } from '../store/actions';
import type { ItemState } from '../store/db';
import type { FeedLook } from '../store/settings';
import type { HiddenView } from '../store/show-hidden';
import { DEFAULT_TABS, type TabSettings, tabGlyph, tabLabel } from '../store/tabs';
import { isContextInvalidated, type RuntimeApi } from './api';
import { extractItem } from './extract';
import { mountGhostButton } from './ghost-button';
import { mountPins } from './pins';
import { isPicking, onPicking, type Veil, veil } from './reveal';
import { watchSamples } from './samples';

/** Time after which a feed whose items all lack its structure gets a warning. */
export const STRUCTURE_CHECK_MS = 4000;
/** Items a feed must show before it can be said to match none. */
const STRUCTURE_MIN_ITEMS = 3;
const FLUSH_RETRIES = 5;
const FLUSH_RETRY_MS = 500;

export interface FeedRuntime {
  /** False when no enabled site profile matches the page. */
  readonly active: boolean;
  /** Hides hidden items, shows them blurred under the veil, or shows them in full. */
  setHiddenView(view: HiddenView): void;
  /** Stops the runtime; with `restore`, the items it hid show again (the page left its feed). */
  dispose(opts?: { restore?: boolean }): void;
}

export interface RuntimeOptions {
  doc: Document;
  url: string;
  sites: Site[];
  api: RuntimeApi;
  /** Called once when the site's login view changes, so the caller can restart the runtime. */
  onViewChange?(): void;
  /** LLM backend (proxy) for auto-ghostify rules; rules are skipped without one (AI off). */
  llm?: LlmBackend;
  /** False once the extension reloaded or updated under this page (orphaned content script). */
  alive?(): boolean;
  /** The ghost button, tray, labels and veil on the site's items. */
  look?: Partial<FeedLook>;
  /** The looks of feeds that have something of their own, by feed name. */
  feedLooks?: Record<string, Partial<FeedLook>>;
  /** Every top-level action (names pinned buttons). */
  actions?: TopAction[];
  /** The lists' names, for the veil's labels. */
  tabs?: TabSettings;
  longPressMs?: number;
  /** How hidden items show at the start (hidden by default). */
  hiddenView?: HiddenView;
}

/** Adds the site's enabled auto-ghostify rules to every feed as feedgrab `llm-text` exclusions. */
export function withRules(profile: SiteProfile, rules: SiteRule[]): SiteProfile {
  const extra = rules
    .filter((r) => r.enabled && r.criteria.trim())
    .map((r) => ({
      kind: 'llm-text' as const,
      criteria: r.criteria.trim(),
      id: r.id,
      origin: 'user' as const,
    }));
  if (!extra.length) return profile;
  return {
    ...profile,
    feeds: profile.feeds.map((f) => ({ ...f, exclude: [...f.exclude, ...extra] })),
  };
}

/** Watches the login indicator (debounced) and reports a view change once. */
function watchView(doc: Document, site: Site, onChange: () => void): () => void {
  const initial = detectView(site, doc);
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Throttled, not debounced: on pages that mutate all the time a debounce would never fire.
  const mo = new MutationObserver(() => {
    if (timer) return;
    timer = setTimeout(() => {
      timer = undefined;
      if (detectView(site, doc) === initial) return;
      mo.disconnect();
      onChange();
    }, 300);
  });
  mo.observe(doc.documentElement, { subtree: true, childList: true, attributes: true });
  return () => {
    clearTimeout(timer);
    mo.disconnect();
  };
}

/**
 * Runs Ghostify on a page: opens the matching feedgrab feed, hides ghosted items (now and as
 * new ones load), lets the user ghostify items with the floating button and applies the site's
 * auto-ghostify rules when an LLM backend is given.
 */
export function startFeedRuntime(opts: RuntimeOptions): FeedRuntime {
  const { doc, url, sites, onViewChange } = opts;
  const site = siteForUrl(sites, url);
  const stopWatch =
    site?.loginIndicator && onViewChange ? watchView(doc, site, onViewChange) : () => {};
  const runtime = startFeed(opts);
  return {
    active: runtime.active,
    setHiddenView: runtime.setHiddenView,
    dispose(o) {
      stopWatch();
      runtime.dispose(o);
    },
  };
}

/** A feed's look as the button, pins and veil take it. */
const pageLook = ({ veil, tray = [], ...button }: Partial<FeedLook>) => ({
  veil,
  button: {
    ...button,
    tray: tray.map((a) => ({ id: a.id, label: a.label, hides: hidesItem(a), glyph: a.glyph })),
  },
});

function startFeed({
  doc,
  url,
  sites,
  api,
  llm,
  alive,
  look = {},
  feedLooks = {},
  actions = [],
  longPressMs,
  tabs = DEFAULT_TABS,
  hiddenView = 'hidden',
}: RuntimeOptions): FeedRuntime {
  const resolved = resolveProfile(sites, url, doc);
  if (!resolved) return { active: false, setHiddenView() {}, dispose() {} };

  const host = new URL(url).hostname;
  const ctx = { host, siteId: resolved.site.id, view: resolved.view, baseUrl: url };
  const params = withSiteParams(resolved.profile, resolved.site.ignoreParams);
  const profile = llm ? withRules(params, resolved.site.rules) : params;
  const feed = openFeed(doc, profile, { builtinExclusions: false, llm });
  const byElement = new WeakMap<Element, FeedItem>();
  // Each feed's look, by feed id; one object per look, so the button redraws only when it changes.
  const siteLook = pageLook(look);
  const looks = new Map(
    profile.feeds.flatMap((f) => {
      const own = f.name && feedLooks[f.name];
      return own ? [[f.id, pageLook(own)] as const] : [];
    }),
  );
  const lookOf = (item: FeedItem) => looks.get(item.feedId) ?? siteLook;
  const hidden = new Map<string, { item: FeedItem; handle: RemovalHandle }>();
  let queue: FeedItem[] = [];
  let disposed = false;
  let orphaned = false;
  // While the picker runs or hidden items are blurred or shown, they stay on the page under a veil.
  let picking = false;
  let view: HiddenView = 'hidden';
  let veiled: Veil | undefined;
  const shown = new Map<string, FeedItem>();
  /** The list each hidden item is in, for the veil's label (unset: Ghostified). */
  const states = new Map<string, ItemState>();
  // Blurred or shown, each veiled item gets an undo button in its veil, at the ghost button's
  // spot, that names its list; only the picker's veil labels the item itself. Shown, the veil is
  // bare: no box, just that button's glyph.
  const drawVeil = () => {
    const undo = view !== 'hidden' && !picking;
    veiled?.set(
      [...shown.values()].map((i) => {
        const state = states.get(i.id) ?? 'ghost';
        const list = tabLabel(tabs, state);
        return {
          el: i.element,
          list,
          look: lookOf(i).veil,
          button: lookOf(i).button,
          undo: undo
            ? { label: list, glyph: tabGlyph(tabs, state), onClick: () => void unhide(i) }
            : undefined,
        };
      }),
      { labelled: !undo, bare: undo && view === 'shown' },
    );
  };

  const hide = (item: FeedItem) => {
    if (veiled) {
      shown.set(item.id, item);
      drawVeil();
    } else if (!hidden.has(item.id)) hidden.set(item.id, { item, handle: removeItem(item) });
  };
  const restore = (id: string) => {
    hidden.get(id)?.handle.restore();
    hidden.delete(id);
    if (shown.delete(id)) drawVeil();
  };

  const pinned = new Map<string, string>();
  const pins = mountPins(doc, {
    onClick(id) {
      const item = feed.items().find((i) => i.id === id && i.connected);
      const pin = pinned.get(id);
      if (item && pin) void perform(item, pin);
    },
  });
  const pinOn = (item: FeedItem, actionId: string) => {
    pinned.set(item.id, actionId);
    const a = actions.find((x) => x.id === actionId);
    pins.set(
      item.id,
      item.element,
      { id: actionId, label: a?.label ?? 'Saved', glyph: a?.glyph },
      lookOf(item).button,
    );
  };
  const pinOff = (id: string) => {
    pinned.delete(id);
    pins.remove(id);
  };

  let flushFails = 0;
  const flush = async () => {
    const batch = queue;
    queue = [];
    let state: Awaited<ReturnType<RuntimeApi['isGhosted']>>;
    try {
      state = await api.isGhosted(
        host,
        batch.map((i) => i.id),
      );
    } catch (e) {
      // The background was briefly away (a restart): ask again rather than show ghosted posts.
      if (
        !disposed &&
        !isContextInvalidated(e) &&
        alive?.() !== false &&
        flushFails < FLUSH_RETRIES
      ) {
        queue = [...batch, ...queue];
        setTimeout(() => void flush().catch(warn), FLUSH_RETRY_MS * 2 ** flushFails++);
      }
      throw e;
    }
    flushFails = 0;
    if (disposed) return;
    const ghosted = new Set(state.hidden);
    for (const item of batch) {
      const st = state.states?.[item.id];
      if (st) states.set(item.id, st);
      if (ghosted.has(item.id)) hide(item);
      const pin = state.pins[item.id];
      if (pin) pinOn(item, pin);
    }
  };

  const track = (item: FeedItem) => {
    byElement.set(item.element, item);
    if (queue.push(item) === 1) queueMicrotask(() => void flush().catch(warn));
  };

  // An auto-ghostify rule matched (feedgrab marks the item excluded by an llm-text rule).
  const autoCheck = (item: FeedItem) => {
    const reason = item.reasons.find((r) => r.kind === 'llm-text');
    if (item.status !== 'excluded' || !reason || hidden.has(item.id) || shown.has(item.id)) return;
    hide(item);
    const auto = {
      ruleId: reason.ruleId,
      criteria: reason.criteria ?? '',
      confidence: reason.confidence ?? 1,
    };
    api
      .autoGhostify({ ...extractItem(item, ctx), auto })
      .then((saved) => saved || restore(item.id))
      .catch((e) => {
        restore(item.id);
        warn(e);
      });
  };

  const offAdded = feed.on('item:added', (item) => {
    track(item);
    autoCheck(item);
  });
  // A known item re-mounted as a new node (re-render, infinite scroll): hide or re-check it.
  const offUpdated = feed.on('item:updated', (item) => {
    autoCheck(item);
    if (byElement.get(item.element) === item) return;
    if (hidden.has(item.id)) {
      hidden.delete(item.id);
      byElement.set(item.element, item);
      hide(item);
    } else if (pinned.has(item.id)) {
      byElement.set(item.element, item);
      pinOn(item, pinned.get(item.id) as string);
    } else track(item);
  });

  const warn = (e: unknown) => {
    if (!isContextInvalidated(e)) console.warn('[ghostify]', e);
  };
  // The background is gone: stop offering the button and ask for a reload once.
  const orphan = () => {
    if (orphaned) return;
    orphaned = true;
    button.hide();
    button.toast(
      'Ghostify was updated. Reload this page to keep using it.',
      { label: 'Reload', run: () => doc.defaultView?.location.reload() },
      15000,
    );
  };

  /** Shows the item as the background now has it (after an Undo). */
  const resync = (item: FeedItem) =>
    api
      .isGhosted(host, [item.id])
      .then((s) => {
        const st = s.states?.[item.id];
        if (st) states.set(item.id, st);
        show(item, { hidden: s.hidden.includes(item.id), pin: s.pins[item.id] });
      })
      .catch(warn);
  /** Unghostifies a veiled item (blurred or shown): a plain post again, with Undo. */
  const unhide = async (item: FeedItem) => {
    const key = `${host}:${item.id}`;
    restore(item.id);
    try {
      await api.unghost(key);
      button.toast('Unghostified', {
        label: 'Undo',
        run: () => {
          api
            .undoAction(key)
            .then(() => resync(item))
            .catch(warn);
        },
      });
    } catch (e) {
      hide(item);
      if (isContextInvalidated(e) || alive?.() === false) return orphan();
      button.toast('Could not unghostify this item');
      console.warn('[ghostify]', e);
    }
  };
  /** Shows the item as the background left it: hidden, pinned, or plain. */
  const show = (item: FeedItem, st: { hidden: boolean; pin?: string }) => {
    if (st.hidden) {
      pinOff(item.id);
      hide(item);
    } else {
      restore(item.id);
      if (st.pin) pinOn(item, st.pin);
      else pinOff(item.id);
    }
  };
  /** Runs a top-level action on an item: hidden at once when it hides, then as the result says. */
  const perform = async (item: FeedItem, actionId: string) => {
    const action = actions.find((a) => a.id === actionId);
    const name = action?.label ?? 'Ghostify';
    const draft = extractItem(item, ctx);
    if (!action || hidesItem(action)) hide(item);
    try {
      const r = await api.act(draft, actionId);
      if (r.item) states.set(item.id, r.item.state);
      show(item, { hidden: !!r.item && !r.item.pin, pin: r.item?.pin });
      const done = !r.item
        ? `${name}: undone`
        : actionId === GHOSTIFY
          ? 'Ghostified'
          : `${name}: done`;
      button.toast(done, {
        label: 'Undo',
        run: () => {
          // Back at once; then as the background left it (e.g. pinned again).
          restore(item.id);
          pinOff(item.id);
          api
            .undoAction(r.key)
            .then(() => resync(item))
            .catch(warn);
        },
      });
    } catch (e) {
      restore(item.id);
      if (isContextInvalidated(e) || alive?.() === false) return orphan();
      button.toast(`Could not run ${name} on this item`);
      console.warn('[ghostify]', e);
    }
  };

  const stopSamples = watchSamples({
    doc,
    url,
    siteId: resolved.site.id,
    profile: resolved.profile,
    feed,
    api,
    warn,
  });

  const button = mountGhostButton(doc, {
    look(el) {
      const item = byElement.get(el);
      return (item ? lookOf(item) : siteLook).button;
    },
    resolve(el) {
      if (orphaned || picking) return undefined;
      if (alive?.() === false) {
        orphan();
        return undefined;
      }
      for (let n: Element | null = el; n; n = n.parentElement) {
        const item = byElement.get(n);
        if (
          item &&
          item.element === n &&
          !hidden.has(item.id) &&
          !shown.has(item.id) &&
          !pinned.has(item.id) &&
          !offStructure(item)
        )
          return n;
      }
      return undefined;
    },
    async onGhost(el) {
      const item = byElement.get(el);
      if (item) await perform(item, GHOSTIFY);
    },
    async onAction(el, actionId) {
      const item = byElement.get(el);
      if (item) await perform(item, actionId);
    },
    longPressMs,
  });

  /** Hidden items come back under the veil (on), or are hidden again (off). */
  const setVeil = (on: boolean) => {
    if (on === !!veiled) return;
    if (on) {
      veiled = veil(doc);
      for (const [id, { item, handle }] of hidden) {
        handle.restore();
        shown.set(id, item);
      }
      hidden.clear();
      drawVeil();
    } else {
      veiled?.destroy();
      veiled = undefined;
      const items = [...shown.values()];
      shown.clear();
      for (const item of items) hide(item);
    }
  };
  // The picker also turns the ghost button and pins off; blurred and shown keep them.
  const setPickingMode = (on: boolean) => {
    if (on === picking) return;
    picking = on;
    pins.hidden(on);
    if (on) button.hide();
    setVeil(picking || view !== 'hidden');
    drawVeil();
  };
  const setHiddenView = (next: HiddenView) => {
    if (next === view) return;
    view = next;
    button.hide();
    setVeil(picking || view !== 'hidden');
    drawVeil();
  };
  const stopPicking = onPicking(doc, setPickingMode);
  setPickingMode(isPicking(doc));
  setHiddenView(hiddenView);

  // A site redesign can leave no item with the saved structure: say so instead of a silent page.
  const shaped = profile.feeds.filter((f) => hasRequired(f.structure)).map((f) => f.id);
  const structureTimer =
    shaped.length > 0
      ? setTimeout(() => {
          if (disposed || orphaned) return;
          const lost = shaped.some((id) => {
            const items = feed.items().filter((i) => i.feedId === id && i.connected);
            return items.length >= STRUCTURE_MIN_ITEMS && items.every(offStructure);
          });
          if (lost)
            button.toast(
              'Ghostify: no post here has every required part saved for this page, so the button is off. Click Edit selectors in the Ghostify popup to update the post structure.',
              undefined,
              15000,
            );
        }, STRUCTURE_CHECK_MS)
      : undefined;

  return {
    active: true,
    setHiddenView,
    dispose(o) {
      disposed = true;
      if (o?.restore) for (const id of [...hidden.keys()]) restore(id);
      clearTimeout(structureTimer);
      stopPicking();
      veiled?.destroy();
      stopSamples();
      offAdded();
      offUpdated();
      button.destroy();
      pins.destroy();
      feed.dispose();
    },
  };
}
