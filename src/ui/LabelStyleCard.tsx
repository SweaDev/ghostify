import { RotateCcw } from 'lucide-react';
import { type CSSProperties, useId } from 'react';
import type { Site } from '../sites/model';
import type { ButtonStyle } from '../store/button-style';
import {
  DEFAULT_LABEL_STYLE,
  LABEL_LIMITS,
  LABEL_POSITIONS,
  LABEL_SHADOWS,
  type LabelPosition,
  type LabelShadow,
  type LabelStyle,
} from '../store/label-style';
import type { Settings } from '../store/settings';
import { BACKDROPS, Group, Range } from './ButtonStyleCard';
import { BUTTON_CSS, glyphSvg, LABEL_CSS, labelVars, styleVars } from './button-look';
import { ColorField } from './ColorField';
import { btnQuiet, card, field } from './kit';
import { hasLabelLook, LABEL_PRESETS } from './label-presets';
import { OwnSwitch } from './SiteScope';
import { Switch } from './Switch';

const WEIGHTS: [number, string][] = [
  [400, 'Regular'],
  [500, 'Medium'],
  [600, 'Semibold'],
  [700, 'Bold'],
  [800, 'Extra bold'],
];

const SHADOW_NAMES: Record<LabelShadow, string> = { none: 'None', soft: 'Soft', strong: 'Strong' };

/** A tray of ghost buttons with one label showing, in the page's own CSS. */
function Tray(props: { label: LabelStyle; button: ButtonStyle; text: string; size?: number }) {
  const button = { ...props.button, size: props.size ?? 30, opacity: 1 };
  const vars = { ...styleVars(button), ...labelVars(props.label) } as CSSProperties;
  return (
    <span
      className={`inline-flex gap-1.5 ${props.label.show ? '' : 'nolabels'} ${
        props.label.position === 'below' ? 'below' : ''
      }`}
      style={vars}
    >
      {['first', 'second', 'third'].map((slot) => (
        <span key={slot} className={`slot${slot === 'first' ? ' show' : ''}`}>
          {slot === 'first' && <span className="lbl">{props.text}</span>}
          <span
            className="gb on inline-block"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: glyphSvg escapes a character glyph
            dangerouslySetInnerHTML={{ __html: glyphSvg(button.glyph) }}
          />
        </span>
      ))}
    </span>
  );
}

/** The label on the three backdrops the ghost button's look uses. */
function Preview(props: { label: LabelStyle; button: ButtonStyle }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {BACKDROPS.map((b) => (
        <figure
          key={b.label}
          aria-label={`Labels on the ${b.label.toLowerCase()}`}
          className={`relative h-28 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 ${b.className}`}
        >
          <div aria-hidden="true" className="flex flex-col gap-2 p-3 pt-16">
            <div className={`h-2 w-11/12 rounded-full ${b.line}`} />
            <div className={`h-2 w-3/4 rounded-full ${b.line}`} />
          </div>
          <div
            className={`absolute right-3 ${props.label.position === 'below' ? 'top-3' : 'top-9'}`}
          >
            <Tray label={props.label} button={props.button} text="Bookmark only" />
          </div>
          <figcaption className={`absolute bottom-1.5 left-3 text-[11px] ${b.text}`}>
            {b.label}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Settings → Appearance: how tray and pin labels look, for all sites or one site. */
export function LabelStyleCard(props: {
  ui: Settings['ui'];
  setUi(ui: Partial<Settings['ui']>): void;
  site?: Site;
  /** The ghost button's look on the same scope, for the previews. */
  button: ButtonStyle;
}) {
  const { ui, setUi, site } = props;
  const ids = { weight: useId(), shadow: useId(), position: useId() };
  const override = site && ui.siteLabelStyles[site.id];
  const value = override || ui.labelStyle;
  const setOverride = (s?: LabelStyle) => {
    if (!site) return;
    const { [site.id]: _, ...rest } = ui.siteLabelStyles;
    setUi({ siteLabelStyles: s ? { ...rest, [site.id]: s } : rest });
  };
  const onChange = (s: LabelStyle) => (site ? setOverride(s) : setUi({ labelStyle: s }));
  const set = (p: Partial<LabelStyle>) => onChange({ ...value, ...p });
  const isDefault = JSON.stringify(value) === JSON.stringify(DEFAULT_LABEL_STYLE);
  return (
    <div className={card}>
      <style>{BUTTON_CSS + LABEL_CSS}</style>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-medium">Labels</h3>
          <p className="text-sm text-zinc-500">
            The name over a tray or pinned button, shown while you hover it (on touch, at the first
            tap). An outline, a shadow or a frosted backdrop keeps it readable on any page.
          </p>
        </div>
        {!isDefault && (!site || override) && (
          <button
            type="button"
            className={btnQuiet}
            aria-label="Reset labels"
            onClick={() => onChange(DEFAULT_LABEL_STYLE)}
          >
            <RotateCcw className="size-4" /> Reset
          </button>
        )}
      </div>
      {site && (
        <div className="mt-3">
          <OwnSwitch
            site={site}
            noun="labels"
            on={!!override}
            onChange={(on) => setOverride(on ? ui.labelStyle : undefined)}
          />
        </div>
      )}
      <fieldset
        disabled={!!site && !override}
        className="mt-4 flex min-w-0 flex-col gap-4 transition disabled:opacity-50"
      >
        <Preview label={value} button={props.button} />
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Label presets</legend>
          {LABEL_PRESETS.map((p) => {
            const on = hasLabelLook(value, p.look);
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={on}
                aria-label={`${p.label} labels`}
                onClick={() => set(p.look)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm transition ${
                  on
                    ? 'border-ghost-400 bg-ghost-50 text-ghost-700 dark:border-ghost-600 dark:bg-ghost-900/40 dark:text-ghost-200'
                    : 'border-zinc-200 hover:border-ghost-300 dark:border-zinc-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="rounded-md px-1.5 font-semibold text-[10px] leading-4"
                  style={{
                    color: p.look.color,
                    background: p.look.background,
                    boxShadow: `0 0 0 ${p.look.outlineWidth}px ${p.look.outline}`,
                  }}
                >
                  Aa
                </span>
                {p.label}
              </button>
            );
          })}
        </fieldset>
        <div className="grid gap-3 md:grid-cols-2">
          <Group title="Text">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-zinc-600 dark:text-zinc-300">Show labels</span>
              <Switch checked={value.show} label="Show labels" onChange={(show) => set({ show })} />
            </div>
            <ColorField label="Text" value={value.color} onChange={(color) => set({ color })} />
            <Range
              label="Text size"
              unit="px"
              range={LABEL_LIMITS.size}
              value={value.size}
              onChange={(size) => set({ size })}
            />
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={ids.weight} className="text-zinc-600 dark:text-zinc-300">
                Text weight
              </label>
              <select
                id={ids.weight}
                value={value.weight}
                onChange={(e) => set({ weight: Number(e.target.value) })}
                className={field}
              >
                {WEIGHTS.map(([w, name]) => (
                  <option key={w} value={w}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </Group>
          <Group title="Pill">
            <ColorField
              label="Background"
              alpha
              value={value.background}
              onChange={(background) => set({ background })}
            />
            <Range
              label="Corner radius"
              unit="px"
              range={LABEL_LIMITS.radius}
              value={value.radius}
              onChange={(radius) => set({ radius })}
            />
            <ColorField
              label="Outline"
              alpha
              value={value.outline}
              onChange={(outline) => set({ outline })}
            />
            <Range
              label="Outline width"
              unit="px"
              step={0.5}
              range={LABEL_LIMITS.outlineWidth}
              value={value.outlineWidth}
              onChange={(outlineWidth) => set({ outlineWidth })}
            />
          </Group>
          <Group title="Depth">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={ids.shadow} className="text-zinc-600 dark:text-zinc-300">
                Shadow
              </label>
              <select
                id={ids.shadow}
                value={value.shadow}
                onChange={(e) => set({ shadow: e.target.value as LabelShadow })}
                className={field}
              >
                {LABEL_SHADOWS.map((k) => (
                  <option key={k} value={k}>
                    {SHADOW_NAMES[k]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block text-zinc-600 dark:text-zinc-300">Frosted backdrop</span>
                <span className="text-xs text-zinc-500">Blurs the page behind the label.</span>
              </span>
              <Switch
                checked={value.blur}
                label="Frosted backdrop"
                onChange={(blur) => set({ blur })}
              />
            </div>
          </Group>
          <Group title="Position">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={ids.position} className="text-zinc-600 dark:text-zinc-300">
                Side
              </label>
              <select
                id={ids.position}
                value={value.position}
                onChange={(e) => set({ position: e.target.value as LabelPosition })}
                className={field}
              >
                {LABEL_POSITIONS.map((k) => (
                  <option key={k} value={k}>
                    {k === 'above' ? 'Above the button' : 'Below the button'}
                  </option>
                ))}
              </select>
            </div>
            <Range
              label="Distance"
              unit="px"
              range={LABEL_LIMITS.gap}
              value={value.gap}
              onChange={(gap) => set({ gap })}
            />
            <div className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block text-zinc-600 dark:text-zinc-300">Flip at the edge</span>
                <span className="text-xs text-zinc-500">
                  Moves the label to the other side when the window edge leaves no room.
                </span>
              </span>
              <Switch
                checked={value.flip}
                label="Flip at the edge"
                onChange={(flip) => set({ flip })}
              />
            </div>
          </Group>
        </div>
      </fieldset>
    </div>
  );
}
