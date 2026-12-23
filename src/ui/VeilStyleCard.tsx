import { RotateCcw } from 'lucide-react';
import { type CSSProperties, useId } from 'react';
import { HIGHLIGHT_CSS, undoSide, veilVars } from '../sites/highlight';
import type { Site } from '../sites/model';
import type { ButtonStyle } from '../store/button-style';
import type { LabelStyle } from '../store/label-style';
import type { ButtonPlacement, Settings } from '../store/settings';
import {
  DEFAULT_VEIL_STYLE,
  VEIL_BORDERS,
  VEIL_LIMITS,
  VEIL_SHADOWS,
  type VeilBorder,
  type VeilLook,
  type VeilShadow,
  type VeilStyle,
} from '../store/veil-style';
import { BACKDROPS, Group, Range } from './ButtonStyleCard';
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

/** A hidden post under the veil, with its undo button, on each backdrop, in the page's own CSS. */
function Preview(props: {
  veil: VeilStyle;
  button: ButtonStyle;
  label: LabelStyle;
  placement: ButtonPlacement;
}) {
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
      {BACKDROPS.map((b) => (
        <figure
          key={b.label}
          aria-label={`The veil on the ${b.label.toLowerCase()}`}
          className={`relative h-36 overflow-hidden rounded-xl border border-zinc-200 p-4 pb-6 dark:border-zinc-800 ${b.className}`}
        >
          <div className="relative h-full">
            <div aria-hidden="true" className="flex flex-col gap-2 p-2">
              <div className={`h-3 w-2/3 rounded-full ${b.line}`} />
              <div className={`h-2 w-11/12 rounded-full ${b.line}`} />
              <div className={`h-2 w-3/4 rounded-full ${b.line}`} />
              <div className={`h-2 w-5/6 rounded-full ${b.line}`} />
            </div>
            <div className="hl ghost" style={veilVars(props.veil) as CSSProperties} />
            <span className={`slot show below ${undoSide(props.placement)}`} style={slot}>
              <span className="lbl">Ghostified</span>
              <span
                className="gb inline-block"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: glyphSvg escapes a character glyph
                dangerouslySetInnerHTML={{ __html: glyphSvg(button.glyph) }}
              />
            </span>
          </div>
          <figcaption className={`absolute bottom-1 left-3 text-[11px] ${b.text}`}>
            {b.label}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Settings → Appearance: how the veil over Blurred hidden posts looks, for all sites or one site. */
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
  const ids = { border: useId(), shadow: useId() };
  const override = site && ui.siteVeilStyles[site.id];
  const value = override || ui.veilStyle;
  const setOverride = (s?: VeilStyle) => {
    if (!site) return;
    const { [site.id]: _, ...rest } = ui.siteVeilStyles;
    setUi({ siteVeilStyles: s ? { ...rest, [site.id]: s } : rest });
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
        <div className="mt-3">
          <OwnSwitch
            site={site}
            noun="veil"
            on={!!override}
            onChange={(on) => setOverride(on ? ui.veilStyle : undefined)}
          />
        </div>
      )}
      <fieldset
        disabled={!!site && !override}
        className="mt-4 flex min-w-0 flex-col gap-4 transition disabled:opacity-50"
      >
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
