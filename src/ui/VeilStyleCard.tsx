import { RotateCcw } from 'lucide-react';
import { type CSSProperties, useId, useState } from 'react';
import { HIGHLIGHT_CSS, undoSide, veilFilter, veilVars } from '../sites/highlight';
import type { Site } from '../sites/model';
import type { ButtonStyle } from '../store/button-style';
import type { LabelStyle } from '../store/label-style';
import { type ButtonPlacement, feedVeilKey, type Settings } from '../store/settings';
import {
  DEFAULT_VEIL_STYLE,
  VEIL_BORDERS,
  VEIL_LIMITS,
  VEIL_MODES,
  VEIL_SHADOWS,
  type VeilBorder,
  type VeilLook,
  type VeilMode,
  type VeilShadow,
  type VeilStyle,
} from '../store/veil-style';
import { Group, Range } from './ButtonStyleCard';
import { BUTTON_CSS, glyphSvg, LABEL_CSS, labelVars, styleVars } from './button-look';
import { ColorField } from './ColorField';
import { btnQuiet, card, field } from './kit';
import { OwnSwitch } from './SiteScope';
import { hasVeilLook, VEIL_PRESETS } from './veil-presets';

const BORDER_NAMES: Record<VeilBorder, string> = {
  dashed: 'Dashed',
  solid: 'Solid',
  dotted: 'Dotted',
  none: 'None',
};
const SHADOW_NAMES: Record<VeilShadow, string> = { none: 'None', soft: 'Soft', strong: 'Strong' };

/** A small square in a preset's tint, border and shadow. */
function Swatch({ look }: { look: VeilLook }) {
  const v = veilVars(look);
  return (
    <span
      aria-hidden="true"
      className="inline-block size-4 rounded bg-zinc-300 dark:bg-zinc-600"
      style={{
        backgroundImage: `linear-gradient(${v['--gv-tint']}, ${v['--gv-tint']})`,
        border: v['--gv-border'],
        boxShadow: v['--gv-shadow'],
      }}
    />
  );
}

const MODES: Record<VeilMode, { name: string; hides: string }> = {
  veil: {
    name: 'Veil',
    hides:
      'Blurs what the page lets it. On some pages, like YouTube’s sidebar, text can show through.',
  },
  deep: { name: 'Deep Veil', hides: 'Blurs the whole post, text included, on every site.' },
  media: { name: 'Media Veil', hides: 'Blurs only pictures and videos. Text stays sharp.' },
};

/**
 * Pages the veil covers a post on. A see-through one has nothing behind its posts that a backdrop
 * blur can reach, so the page's colour is outside what the blur copies.
 */
const PAGES: { label: string; color: string; text: string; seeThrough?: boolean }[] = [
  { label: 'Light page', color: '#ffffff', text: '#18181b' },
  { label: 'Dark page', color: '#18181b', text: '#f4f4f5' },
  { label: 'See-through page', color: '#0f0f0f', text: '#f1f1f1', seeThrough: true },
];

/** A hidden post under the veil, with its undo button, on each page, in the page's own CSS. */
function Preview(props: {
  veil: VeilStyle;
  button: ButtonStyle;
  label: LabelStyle;
  placement: ButtonPlacement;
}) {
  const { veil } = props;
  const { corner } = props.placement;
  const button = { ...props.button, size: 26 };
  const slot = {
    ...styleVars(button),
    ...labelVars(props.label),
    position: 'absolute',
    [corner.startsWith('top') ? 'top' : 'bottom']: 6,
    [corner.endsWith('left') ? 'left' : 'right']: 6,
  } as CSSProperties;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {PAGES.map((p) => (
        <figure
          key={p.label}
          aria-label={`The veil on the ${p.label.toLowerCase()}`}
          className="relative h-36 overflow-hidden rounded-xl border border-zinc-200 p-4 pb-6 dark:border-zinc-800"
          style={{ backgroundColor: p.color, color: p.text }}
        >
          <div className="h-full" style={p.seeThrough ? { opacity: 0.999 } : undefined}>
            <div
              className="relative isolate h-full"
              style={veil.mode === 'deep' ? { backgroundColor: p.color } : undefined}
            >
              <div aria-hidden="true" className="flex flex-col gap-1 p-2">
                <span
                  data-media
                  className="h-11 w-20 shrink-0 rounded-md bg-[radial-gradient(circle_at_75%_25%,#fde68a_0,#f59e0b_18%,transparent_40%),linear-gradient(160deg,#fb923c,#be185d_45%,#1e3a8a)]"
                  style={veil.mode === 'media' ? { filter: veilFilter(veil) } : undefined}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold text-xs">How tides shape a harbour</span>
                  <span className="text-[11px] opacity-70">Harbour Films · 12K views</span>
                </span>
              </div>
              <div className="hl ghost" style={veilVars(veil) as CSSProperties} />
              <span className={`slot show below ${undoSide(props.placement)}`} style={slot}>
                <span className="lbl">Ghostified</span>
                <span
                  className="gb inline-block"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: glyphSvg escapes a character glyph
                  dangerouslySetInnerHTML={{ __html: glyphSvg(button.glyph) }}
                />
              </span>
            </div>
          </div>
          <figcaption className="absolute bottom-1 left-3 text-[11px] opacity-60">
            {p.label}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** What the veil hides: its mode. */
function ModePicker(props: { value: VeilMode; onChange(mode: VeilMode): void }) {
  const id = useId();
  return (
    <fieldset className="grid gap-2 sm:grid-cols-3">
      <legend className="sr-only">What the veil hides</legend>
      {VEIL_MODES.map((mode) => (
        <label
          key={mode}
          className={`flex cursor-pointer gap-2 rounded-xl border p-3 text-sm transition ${
            mode === props.value
              ? 'border-ghost-400 bg-ghost-50 dark:border-ghost-600 dark:bg-ghost-900/40'
              : 'border-zinc-200 hover:border-ghost-300 dark:border-zinc-700'
          }`}
        >
          <input
            type="radio"
            name={id}
            checked={mode === props.value}
            onChange={() => props.onChange(mode)}
            aria-label={MODES[mode].name}
            aria-describedby={`${id}-${mode}`}
            className="mt-1 self-start accent-ghost-500"
          />
          <span>
            <span className="block font-medium">{MODES[mode].name}</span>
            <span id={`${id}-${mode}`} className="block text-xs text-zinc-500">
              {MODES[mode].hides}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/**
 * Settings → Appearance: what the veil over Blurred hidden posts hides and how it looks, for all
 * sites, one site or one of its feeds.
 */
export function VeilStyleCard(props: {
  ui: Settings['ui'];
  setUi(ui: Partial<Settings['ui']>): void;
  site?: Site;
  /** The ghost button's look, labels and spot on the same scope, for the preview. */
  button: ButtonStyle;
  label: LabelStyle;
  placement: ButtonPlacement;
}) {
  const { ui, setUi, site } = props;
  const ids = { border: useId(), shadow: useId(), feed: useId() };
  const [picked, setPicked] = useState('');
  const feeds = site?.profiles.flatMap((e) =>
    e.profile.feeds.flatMap((f) => (f.name ? [{ name: f.name, path: e.profile.pathPattern }] : [])),
  );
  const feed = feeds?.find((f) => f.name === picked)?.name;
  const all = feed ? 'feedVeilStyles' : 'siteVeilStyles';
  const key = site && (feed ? feedVeilKey(site.id, feed) : site.id);
  const override = key && ui[all][key];
  const inherited = (site && feed && ui.siteVeilStyles[site.id]) || ui.veilStyle;
  const value = override || inherited;
  const setOverride = (s?: VeilStyle) => {
    if (!key) return;
    const { [key]: _, ...rest } = ui[all];
    setUi({ [all]: s ? { ...rest, [key]: s } : rest });
  };
  const onChange = (s: VeilStyle) => (site ? setOverride(s) : setUi({ veilStyle: s }));
  const set = (p: Partial<VeilStyle>) => onChange({ ...value, ...p });
  const isDefault = hasVeilLook(value, DEFAULT_VEIL_STYLE);
  return (
    <div className={card}>
      <style>{HIGHLIGHT_CSS + BUTTON_CSS + LABEL_CSS}</style>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-medium">Veil</h3>
          <p className="text-sm text-zinc-500">
            What covers a hidden post while it is <strong>Blurred</strong> (and while you pick a
            feed), with its undo button.
          </p>
        </div>
        {!isDefault && (!site || override) && (
          <button
            type="button"
            className={btnQuiet}
            aria-label="Reset veil"
            onClick={() => onChange(DEFAULT_VEIL_STYLE)}
          >
            <RotateCcw className="size-4" /> Reset
          </button>
        )}
      </div>
      {site && (
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          {!!feeds?.length && (
            <span className="flex min-w-0 items-center gap-3 text-sm">
              <label htmlFor={ids.feed} className="text-zinc-600 dark:text-zinc-300">
                Feed
              </label>
              <select
                id={ids.feed}
                value={feed ?? ''}
                onChange={(e) => setPicked(e.target.value)}
                className={`${field} min-w-0`}
              >
                <option value="">All feeds of {site.label}</option>
                {feeds.map((f) => (
                  <option key={f.name} value={f.name}>
                    {`${f.name} · ${f.path}`}
                    {ui.feedVeilStyles[feedVeilKey(site.id, f.name)] ? ' (own veil)' : ''}
                  </option>
                ))}
              </select>
            </span>
          )}
          <OwnSwitch
            site={site}
            {...(feed && { feed })}
            noun="veil"
            on={!!override}
            onChange={(on) => setOverride(on ? inherited : undefined)}
          />
        </div>
      )}
      <fieldset
        disabled={!!site && !override}
        className="mt-4 flex min-w-0 flex-col gap-4 transition disabled:opacity-50"
      >
        <ModePicker value={value.mode} onChange={(mode) => set({ mode })} />
        {value.mode !== 'veil' && value.blur === 0 && (
          <p role="status" className="text-amber-700 text-xs dark:text-amber-300">
            Post blur is 0, so {MODES[value.mode].name} blurs nothing. Raise it below.
          </p>
        )}
        <Preview
          veil={value}
          button={props.button}
          label={props.label}
          placement={props.placement}
        />
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Veil presets</legend>
          {VEIL_PRESETS.map((p) => {
            const on = hasVeilLook(value, p.look);
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={on}
                aria-label={`${p.label} veil`}
                onClick={() => set(p.look)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm transition ${
                  on
                    ? 'border-ghost-400 bg-ghost-50 text-ghost-700 dark:border-ghost-600 dark:bg-ghost-900/40 dark:text-ghost-200'
                    : 'border-zinc-200 hover:border-ghost-300 dark:border-zinc-700'
                }`}
              >
                <Swatch look={p.look} />
                {p.label}
              </button>
            );
          })}
        </fieldset>
        <div className="grid gap-3 md:grid-cols-2">
          <Group title="Tint">
            <ColorField
              label="Tint colour"
              value={value.color}
              onChange={(color) => set({ color })}
            />
            <Range
              label="Tint opacity"
              unit="%"
              range={VEIL_LIMITS.opacity}
              value={value.opacity}
              onChange={(opacity) => set({ opacity })}
            />
          </Group>
          <Group title="Post behind">
            <Range
              label="Post blur"
              unit="px"
              range={VEIL_LIMITS.blur}
              value={value.blur}
              onChange={(blur) => set({ blur })}
            />
            <Range
              label="Colour kept"
              unit="%"
              range={VEIL_LIMITS.saturation}
              value={value.saturation}
              onChange={(saturation) => set({ saturation })}
            />
          </Group>
          <Group title="Border">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={ids.border} className="text-zinc-600 dark:text-zinc-300">
                Border line
              </label>
              <select
                id={ids.border}
                value={value.borderStyle}
                onChange={(e) => set({ borderStyle: e.target.value as VeilBorder })}
                className={field}
              >
                {VEIL_BORDERS.map((k) => (
                  <option key={k} value={k}>
                    {BORDER_NAMES[k]}
                  </option>
                ))}
              </select>
            </div>
            <ColorField
              label="Border colour"
              alpha
              value={value.border}
              onChange={(border) => set({ border })}
            />
            <Range
              label="Line width"
              unit="px"
              range={VEIL_LIMITS.borderWidth}
              value={value.borderWidth}
              onChange={(borderWidth) => set({ borderWidth })}
            />
            <Range
              label="Corners"
              unit="px"
              range={VEIL_LIMITS.radius}
              value={value.radius}
              onChange={(radius) => set({ radius })}
            />
          </Group>
          <Group title="Outer shadow">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={ids.shadow} className="text-zinc-600 dark:text-zinc-300">
                Shadow strength
              </label>
              <select
                id={ids.shadow}
                value={value.shadow}
                onChange={(e) => set({ shadow: e.target.value as VeilShadow })}
                className={field}
              >
                {VEIL_SHADOWS.map((k) => (
                  <option key={k} value={k}>
                    {SHADOW_NAMES[k]}
                  </option>
                ))}
              </select>
            </div>
            <ColorField
              label="Shadow colour"
              value={value.shadowColor}
              onChange={(shadowColor) => set({ shadowColor })}
            />
            <p className="text-xs text-zinc-500">
              It falls outside the post, so a site that clips its posts hides it.
            </p>
          </Group>
        </div>
      </fieldset>
    </div>
  );
}
