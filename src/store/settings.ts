import { storage } from 'wxt/utils/storage';
import { DEFAULT_BROWSER, type Device } from '../ai/browser/catalog';
import {
  type ActionSettings,
  DEFAULT_ACTIONS,
  normalizeActions,
  type TopAction,
  trayFor,
} from './actions';
import { type ButtonStyle, DEFAULT_BUTTON_STYLE, normalizeStyle } from './button-style';
import { ofFeeds, resolveScoped } from './feed-key';
import { DEFAULT_LABEL_STYLE, type LabelStyle, migrateLabel, normalizeLabel } from './label-style';
import { DEFAULT_TABS, normalizeTabs, type TabSettings } from './tabs';
import { DEFAULT_VEIL_STYLE, normalizeVeil, type VeilStyle } from './veil-style';

/** `browser` runs downloaded models in the browser itself (no GPU, server or key needed). */
export type Provider = 'browser' | 'ollama' | 'openai' | 'openrouter' | 'gemini';
export type Purpose = 'embedding' | 'general' | 'decision';
export type KeyProvider = Exclude<Provider, 'ollama' | 'browser'>;
export type Keys = Partial<Record<KeyProvider, string>>;

export interface ModelRef {
  provider: Provider;
  model: string;
  /** OpenRouter only: the provider lists this as a decision model (saved when it is picked). */
  systemOne?: boolean;
}

export type PromptKey = 'enrich' | 'digest' | 'ask' | 'rule';
export type Prompts = Record<PromptKey, string>;

export const DEFAULT_PROMPTS: Prompts = {
  enrich:
    'You describe items from content feeds (posts, videos, articles). Write a neutral one-sentence summary of what the item is about and 1-5 short lowercase topic tags. Use only the given text.',
  digest:
    'Summarize the given article for someone deciding whether to read it. Start with one sentence on what it is about, then 3-6 short bullet points with the key points, then one line on who it is for. Use only the given text. Write plain text with "- " bullets.',
  ask: 'You answer questions about one article, using only its text below. Be concise. If the article does not answer the question, say so.',
  rule: 'Does this feed item match the rule: "{rule}"?',
};

export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/** Where the floating ghost button sits on a hovered feed item, in px from its corner. */
export interface ButtonPlacement {
  corner: Corner;
  /** Distance from the item's top or bottom edge (per `corner`). */
  vertical: number;
  /** Distance from the item's left or right edge (per `corner`). */
  horizontal: number;
}

export const MAX_BUTTON_MARGIN = 200;

export type SortBy = 'date' | 'relevance';
export type SortOrder = 'desc' | 'asc' | 'random';
/** How the Ghostify page orders items. */
export interface Sort {
  by: SortBy;
  order: SortOrder;
  /** Keeps a random order stable while the list updates; a new seed reshuffles. */
  seed: number;
}

export interface Settings {
  ai: {
    enabled: boolean;
    /** System prompts (and the System One rule question, with `{rule}`). */
    prompts: Prompts;
    ollamaBaseUrl: string;
    /** Where in-browser models run: CPU (WebAssembly) or GPU (WebGPU). */
    device: Device;
    embedding: ModelRef;
    general: ModelRef;
    decision: ModelRef;
  };
  ui: {
    theme: 'system' | 'light' | 'dark';
    ghostButton: ButtonPlacement;
    /** Per-site placements (by site id) that replace `ghostButton` on that site. */
    siteGhostButtons: Record<string, ButtonPlacement>;
    /** Per-feed placements (by `feedKey`) that replace the site's on that feed. */
    feedGhostButtons: Record<string, ButtonPlacement>;
    /** How the ghost button looks. */
    buttonStyle: ButtonStyle;
    /** Per-site styles (by site id) that replace `buttonStyle` on that site. */
    siteButtonStyles: Record<string, ButtonStyle>;
    /** Per-feed styles (by `feedKey`) that replace the site's on that feed. */
    feedButtonStyles: Record<string, ButtonStyle>;
    /** How tray and pin labels look. */
    labelStyle: LabelStyle;
    /** Per-site label styles (by site id) that replace `labelStyle` on that site. */
    siteLabelStyles: Record<string, LabelStyle>;
    /** Per-feed label styles (by `feedKey`) that replace the site's on that feed. */
    feedLabelStyles: Record<string, LabelStyle>;
    /** What the veil over Blurred posts hides, and how it looks. */
    veilStyle: VeilStyle;
    /** Per-site veil styles (by site id) that replace `veilStyle` on that site. */
    siteVeilStyles: Record<string, VeilStyle>;
    /** Per-feed veil styles (by `feedKey`) that replace the site's on that feed. */
    feedVeilStyles: Record<string, VeilStyle>;
    sort: Sort;
    /** Ghostify page search uses semantic (AI) search. */
    semantic: boolean;
  };
  /** Top-level actions, the long-press tray and its labels. */
  actions: ActionSettings;
  /** The lists items are kept in, and the popup's tabs. */
  tabs: TabSettings;
  /** The popup's page card. */
  page: {
    /** "Offline copy" starts checked: saving the open page also keeps its readable article. */
    captureOffline: boolean;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  ai: {
    enabled: false,
    ollamaBaseUrl: 'http://localhost:11434',
    device: 'wasm',
    embedding: { provider: 'browser', model: DEFAULT_BROWSER.embedding },
    general: { provider: 'browser', model: DEFAULT_BROWSER.general },
    decision: { provider: 'browser', model: DEFAULT_BROWSER.decision },
    prompts: DEFAULT_PROMPTS,
  },
  ui: {
    theme: 'system',
    ghostButton: { corner: 'top-right', vertical: 8, horizontal: 8 },
    siteGhostButtons: {},
    feedGhostButtons: {},
    buttonStyle: DEFAULT_BUTTON_STYLE,
    siteButtonStyles: {},
    feedButtonStyles: {},
    labelStyle: DEFAULT_LABEL_STYLE,
    siteLabelStyles: {},
    feedLabelStyles: {},
    veilStyle: DEFAULT_VEIL_STYLE,
    siteVeilStyles: {},
    feedVeilStyles: {},
    sort: { by: 'date', order: 'desc', seed: 0 },
    semantic: false,
  },
  actions: DEFAULT_ACTIONS,
  tabs: DEFAULT_TABS,
  page: { captureOffline: false },
};

const settingsItem = storage.defineItem<Partial<Settings>>('local:settings', { fallback: {} });

const mapValues = <T>(map: Record<string, T> | undefined, f: (v: unknown) => T) =>
  Object.fromEntries(Object.entries(map ?? {}).map(([k, v]) => [k, f(v)]));

/** Stored settings over the defaults (so new fields get their defaults). */
export function withDefaults(s: Partial<Settings>): Settings {
  return {
    ai: {
      ...DEFAULT_SETTINGS.ai,
      ...s.ai,
      prompts: { ...DEFAULT_PROMPTS, ...s.ai?.prompts },
    },
    ui: {
      ...DEFAULT_SETTINGS.ui,
      ...s.ui,
      ghostButton: { ...DEFAULT_SETTINGS.ui.ghostButton, ...s.ui?.ghostButton },
      siteGhostButtons: { ...s.ui?.siteGhostButtons },
      feedGhostButtons: { ...s.ui?.feedGhostButtons },
      buttonStyle: normalizeStyle(s.ui?.buttonStyle),
      siteButtonStyles: mapValues(s.ui?.siteButtonStyles, normalizeStyle),
      feedButtonStyles: mapValues(s.ui?.feedButtonStyles, normalizeStyle),
      // Before v4.2 the label was set in Settings → Actions (`actions.label`).
      labelStyle: migrateLabel(
        s.ui?.labelStyle,
        (s.actions as { label?: unknown } | undefined)?.label,
      ),
      siteLabelStyles: mapValues(s.ui?.siteLabelStyles, normalizeLabel),
      feedLabelStyles: mapValues(s.ui?.feedLabelStyles, normalizeLabel),
      veilStyle: normalizeVeil(s.ui?.veilStyle),
      siteVeilStyles: mapValues(s.ui?.siteVeilStyles, normalizeVeil),
      feedVeilStyles: mapValues(s.ui?.feedVeilStyles, normalizeVeil),
      sort: { ...DEFAULT_SETTINGS.ui.sort, ...s.ui?.sort },
    },
    actions: normalizeActions(s.actions),
    tabs: normalizeTabs(s.tabs),
    page: { ...DEFAULT_SETTINGS.page, ...s.page },
  };
}

/** The looks a site or feed can have of its own, each with its copies. */
export const uiScopes = (ui: Settings['ui']) => ({
  placement: { all: ui.ghostButton, sites: ui.siteGhostButtons, feeds: ui.feedGhostButtons },
  style: { all: ui.buttonStyle, sites: ui.siteButtonStyles, feeds: ui.feedButtonStyles },
  label: { all: ui.labelStyle, sites: ui.siteLabelStyles, feeds: ui.feedLabelStyles },
  veil: { all: ui.veilStyle, sites: ui.siteVeilStyles, feeds: ui.feedVeilStyles },
});

/** Where the ghost button sits on a feed (or a site, or everywhere). */
export const placementFor = (s: Settings, siteId?: string, feedName?: string): ButtonPlacement =>
  resolveScoped(uiScopes(s.ui).placement, siteId, feedName);

/** How the ghost button looks on a feed (or a site, or everywhere). */
export const styleFor = (s: Settings, siteId?: string, feedName?: string): ButtonStyle =>
  resolveScoped(uiScopes(s.ui).style, siteId, feedName);

/** How tray and pin labels look on a feed (or a site, or everywhere). */
export const labelFor = (s: Settings, siteId?: string, feedName?: string): LabelStyle =>
  resolveScoped(uiScopes(s.ui).label, siteId, feedName);

/** The veil on a feed (or a site, or everywhere). */
export const veilFor = (s: Settings, siteId?: string, feedName?: string): VeilStyle =>
  resolveScoped(uiScopes(s.ui).veil, siteId, feedName);

/** Everything a page shows on a feed's items. */
export interface FeedLook {
  placement: ButtonPlacement;
  style: ButtonStyle;
  label: LabelStyle;
  veil: VeilStyle;
  /** The long-press tray. */
  tray: TopAction[];
}

export const lookFor = (s: Settings, siteId?: string, feedName?: string): FeedLook => ({
  placement: placementFor(s, siteId, feedName),
  style: styleFor(s, siteId, feedName),
  label: labelFor(s, siteId, feedName),
  veil: veilFor(s, siteId, feedName),
  tray: trayFor(s.actions, siteId, feedName),
});

/** The looks of a site's feeds that have something of their own, by feed name. */
export function feedLooksOf(s: Settings, siteId: string): Record<string, FeedLook> {
  const maps = [...Object.values(uiScopes(s.ui)).map((x) => x.feeds), s.actions.feedTrays];
  const names = maps.flatMap((map) => Object.keys(ofFeeds<unknown>(map, siteId)));
  return Object.fromEntries([...new Set(names)].map((name) => [name, lookFor(s, siteId, name)]));
}

/** A prompt, or its default when the stored one is blank. */
export const prompt = (s: Settings, k: PromptKey) => s.ai.prompts[k].trim() || DEFAULT_PROMPTS[k];

export const getSettings = async () => withDefaults(await settingsItem.getValue());
export const saveSettings = (s: Settings) => settingsItem.setValue(s);

/**
 * `next`'s changes from `base` applied to `latest`, per top-level key, so a page saving a copy
 * it edited keeps what another page saved meanwhile.
 */
export function mergeSettings(base: Settings, next: Settings, latest: Settings): Settings {
  const out = { ...latest };
  for (const k of Object.keys(next) as (keyof Settings)[]) {
    if (JSON.stringify(next[k]) !== JSON.stringify(base[k])) Object.assign(out, { [k]: next[k] });
  }
  return out;
}
export const watchSettings = (cb: (s: Settings) => void) =>
  settingsItem.watch((v) => cb(withDefaults(v ?? {})));
