import { RotateCcw } from 'lucide-react';
import { useId } from 'react';
import type { ButtonStyle } from '../store/button-style';
import { feedKey, ofFeeds, type Scoped } from '../store/feed-key';
import {
  type ButtonPlacement,
  type Corner,
  DEFAULT_SETTINGS,
  MAX_BUTTON_MARGIN,
  type Settings,
  uiScopes,
} from '../store/settings';
import { ButtonPreview, ButtonStyleCard } from './ButtonStyleCard';
import { GhostIcon } from './GhostIcon';
import { btnQuiet, card, field } from './kit';
import { LabelStyleCard } from './LabelStyleCard';
import {
  OwnSwitch,
  ownList,
  type Scope,
  type ScopedValue,
  ScopePicker,
  scopedValue,
  useScope,
} from './SiteScope';
import { useSites } from './SitesSettings';
import { useSettings } from './useSettings';
import { VeilStyleCard } from './VeilStyleCard';

const CORNERS: { key: Corner; label: string }[] = [
  { key: 'top-left', label: 'Top left' },
  { key: 'top-right', label: 'Top right' },
  { key: 'bottom-left', label: 'Bottom left' },
  { key: 'bottom-right', label: 'Bottom right' },
];

/** Preview offsets are capped so large margins still fit the mock item. */
const PREVIEW_MAX = 40;

const clampMargin = (n: number) =>
  Number.isFinite(n) ? Math.min(MAX_BUTTON_MARGIN, Math.max(0, Math.round(n))) : 0;

export function AppearanceSettings() {
  const [settings, update] = useSettings();
  const sites = useSites();
  const { scope, pickSite, pickFeed } = useScope(sites);
  if (!settings) return null;
  const setUi = (ui: Partial<Settings['ui']>) =>
    update({ ...settings, ui: { ...settings.ui, ...ui } });
  const { ui } = settings;
  const scopes = uiScopes(ui);
  const placement = scopedValue(scopes.placement, scope, ({ all, sites, feeds }) =>
    setUi({
      ghostButton: all ?? ui.ghostButton,
      siteGhostButtons: sites ?? ui.siteGhostButtons,
      feedGhostButtons: feeds ?? ui.feedGhostButtons,
    }),
  );
  const style = scopedValue(scopes.style, scope, ({ all, sites, feeds }) =>
    setUi({
      buttonStyle: all ?? ui.buttonStyle,
      siteButtonStyles: sites ?? ui.siteButtonStyles,
      feedButtonStyles: feeds ?? ui.feedButtonStyles,
    }),
  );
  const label = scopedValue(scopes.label, scope, ({ all, sites, feeds }) =>
    setUi({
      labelStyle: all ?? ui.labelStyle,
      siteLabelStyles: sites ?? ui.siteLabelStyles,
      feedLabelStyles: feeds ?? ui.feedLabelStyles,
    }),
  );
  const veil = scopedValue(scopes.veil, scope, ({ all, sites, feeds }) =>
    setUi({
      veilStyle: all ?? ui.veilStyle,
      siteVeilStyles: sites ?? ui.siteVeilStyles,
      feedVeilStyles: feeds ?? ui.feedVeilStyles,
    }),
  );
  /** What a site, or a feed of it, has of its own. */
  const own = (siteId: string, feed?: string) => {
    const has = (s: Scoped<unknown>) =>
      feed ? feedKey(siteId, feed) in s.feeds : siteId in s.sites;
    return ownList([
      has(scopes.placement) && 'position',
      has(scopes.style) && 'look',
      has(scopes.label) && 'labels',
      has(scopes.veil) && 'veil',
      !feed &&
        Object.values(scopes).some((s) => Object.keys(ofFeeds<unknown>(s.feeds, siteId)).length) &&
        'feed settings',
    ]);
  };
  return (
    <section className="flex flex-col gap-4">
      <label className={`${card} flex items-center justify-between gap-4`}>
        <span>
          <span className="block font-medium">Theme</span>
          <span className="text-sm text-zinc-500">Applies to the popup and Ghostify pages.</span>
        </span>
        <select
          value={settings.ui.theme}
          onChange={(e) => setUi({ theme: e.target.value as Settings['ui']['theme'] })}
          className={field}
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Ghost button</h2>
          <p className="text-sm text-zinc-500">
            Shown on a feed item you hover, with its tray's labels. Pick a site, or one of its
            feeds, to give it its own position, look, labels or veil.
          </p>
        </div>
        <ScopePicker
          sites={sites}
          scope={scope}
          pickSite={pickSite}
          pickFeed={pickFeed}
          own={own}
        />
      </div>
      <ButtonPlacementCard own={placement} scope={scope} style={style.value} />
      <ButtonStyleCard own={style} scope={scope} />
      <LabelStyleCard own={label} scope={scope} button={style.value} />
      <VeilStyleCard
        own={veil}
        scope={scope}
        button={style.value}
        label={label.value}
        placement={placement.value}
      />
    </section>
  );
}

function ButtonPlacementCard(props: {
  /** The setting on the picked site or feed. */
  own: ScopedValue<ButtonPlacement>;
  scope: Scope;
  style: ButtonStyle;
}) {
  const { value, editable, set: onChange } = props.own;
  const set = (p: Partial<ButtonPlacement>) => onChange({ ...value, ...p });
  const fallback = DEFAULT_SETTINGS.ui.ghostButton;
  const isDefault = (Object.keys(fallback) as (keyof ButtonPlacement)[]).every(
    (k) => value[k] === fallback[k],
  );
  const top = value.corner.startsWith('top');
  const left = value.corner.endsWith('left');
  return (
    <div className={card}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-medium">Position</h3>
          <p className="text-sm text-zinc-500">
            Where the ghost button sits on the item. If it covers something you need, pick another
            corner, then fine-tune its distance from the edges.
          </p>
        </div>
        {!props.scope.site && !isDefault && (
          <button type="button" className={btnQuiet} onClick={() => onChange(fallback)}>
            <RotateCcw className="size-4" /> Reset
          </button>
        )}
      </div>
      {props.scope.site && (
        <div className="mt-3">
          <OwnSwitch
            scope={props.scope}
            noun="position"
            on={editable}
            onChange={props.own.setOwn}
          />
        </div>
      )}
      <fieldset
        disabled={!editable}
        className="mt-4 flex min-w-0 flex-col gap-5 transition disabled:opacity-50 sm:flex-row sm:items-center"
      >
        <fieldset className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 sm:w-72 dark:border-zinc-800 dark:bg-zinc-950/60">
          <legend className="sr-only">Button corner</legend>
          <MockItem />
          {CORNERS.map((c) => (
            <CornerOption
              key={c.key}
              corner={c.key}
              label={c.label}
              placement={value}
              style={props.style}
              onSelect={() => set({ corner: c.key })}
            />
          ))}
        </fieldset>
        <div className="flex flex-col gap-3">
          <MarginInput
            label={top ? 'From top' : 'From bottom'}
            value={value.vertical}
            onChange={(vertical) => set({ vertical })}
          />
          <MarginInput
            label={left ? 'From left' : 'From right'}
            value={value.horizontal}
            onChange={(horizontal) => set({ horizontal })}
          />
        </div>
      </fieldset>
    </div>
  );
}

/** Skeleton of a feed item (thumbnail and text lines), purely decorative. */
function MockItem() {
  const line = 'h-2 rounded-full bg-zinc-200 dark:bg-zinc-800';
  return (
    <div aria-hidden="true" className="flex h-full gap-3 p-4">
      <div className="h-full w-20 shrink-0 rounded-lg bg-zinc-200/80 dark:bg-zinc-800" />
      <div className="flex flex-1 flex-col justify-center gap-2.5">
        <div className={`${line} w-11/12 bg-zinc-300 dark:bg-zinc-700`} />
        <div className={`${line} w-3/4`} />
        <div className={`${line} w-5/6`} />
        <div className={`${line} w-1/2`} />
      </div>
    </div>
  );
}

function CornerOption(props: {
  corner: Corner;
  label: string;
  placement: ButtonPlacement;
  style: ButtonStyle;
  onSelect(): void;
}) {
  const { corner, label, placement, onSelect } = props;
  const on = placement.corner === corner;
  const y = on ? Math.min(placement.vertical, PREVIEW_MAX) : 6;
  const x = on ? Math.min(placement.horizontal, PREVIEW_MAX) : 6;
  return (
    <label
      title={label}
      style={{
        [corner.startsWith('top') ? 'top' : 'bottom']: y,
        [corner.endsWith('left') ? 'left' : 'right']: x,
      }}
      className="group/c absolute size-8 cursor-pointer transition-all"
    >
      <input
        type="radio"
        name="ghost-button-corner"
        aria-label={label}
        checked={on}
        onChange={onSelect}
        className="peer sr-only"
      />
      {on ? (
        <span className="block rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-ghost-500 peer-focus-visible:outline-offset-2">
          <ButtonPreview
            style={{ ...props.style, size: 32, opacity: 1 }}
            className="pointer-events-none"
          />
        </span>
      ) : (
        <span className="grid size-full place-items-center rounded-full border-2 border-ghost-300/70 border-dashed bg-white/70 transition group-hover/c:border-ghost-400 peer-focus-visible:outline-2 peer-focus-visible:outline-ghost-500 peer-focus-visible:outline-offset-2 dark:border-ghost-700 dark:bg-zinc-900/70">
          <GhostIcon className="size-4 opacity-0 transition group-hover/c:opacity-60" />
        </span>
      )}
    </label>
  );
}

function MarginInput(props: { label: string; value: number; onChange(n: number): void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <label htmlFor={id} className="w-24 text-zinc-600 dark:text-zinc-300">
        {props.label}
      </label>
      <span className="flex items-center gap-1.5">
        <input
          id={id}
          type="number"
          min={0}
          max={MAX_BUTTON_MARGIN}
          step={1}
          value={props.value}
          onChange={(e) => props.onChange(clampMargin(e.target.valueAsNumber))}
          className={`${field} w-20 tabular-nums`}
        />
        <span aria-hidden="true" className="text-zinc-400">
          px
        </span>
      </span>
    </div>
  );
}
