import { RotateCcw } from 'lucide-react';
import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import type { Site } from '../sites/model';
import {
  type ButtonStyle,
  CLICK_MOTIONS,
  type ClickMotion,
  DEFAULT_BUTTON_STYLE,
  HOVER_MOTIONS,
  type HoverMotion,
  LIMITS,
  type Shadow,
} from '../store/button-style';
import { ART_IDS, type ArtId, art, EMOJI_GHOST } from '../store/glyph';
import type { Settings } from '../store/settings';
import { BUTTON_CSS, glyphSvg, motionClasses, styleVars } from './button-look';
import { CLICK, clickMs, HOVER } from './button-motion';
import { hasLook, PRESETS } from './button-presets';
import { ColorField } from './ColorField';
import { ART } from './glyph-art';
import { btnQuiet, card, field } from './kit';
import { OwnSwitch } from './SiteScope';
import { Switch } from './Switch';

/** The ghost button as it looks on a page (shares the page button's CSS). */
export function ButtonPreview(props: { style: ButtonStyle; className?: string }) {
  return (
    <span
      className={`gb inline-block shrink-0 ${props.className ?? ''}`}
      style={styleVars(props.style) as CSSProperties}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: glyphSvg escapes a character glyph
      dangerouslySetInnerHTML={{ __html: glyphSvg(props.style.glyph) }}
    />
  );
}

/** Backgrounds the button has to stand out on: a light page, a dark page and a photo. */
export const BACKDROPS: { label: string; className: string; line: string; text: string }[] = [
  { label: 'Light page', className: 'bg-white', line: 'bg-zinc-200', text: 'text-zinc-400' },
  { label: 'Dark page', className: 'bg-zinc-900', line: 'bg-zinc-700', text: 'text-zinc-500' },
  {
    label: 'Photo',
    className:
      'bg-[radial-gradient(circle_at_75%_25%,#fde68a_0,#f59e0b_18%,transparent_40%),linear-gradient(160deg,#fb923c,#be185d_45%,#1e3a8a)]',
    line: 'bg-white/40',
    text: 'text-white/85',
  },
];

/** Previews on three backdrops; hovering one replays the hover animation, clicking plays a click. */
function Preview({ style }: { style: ButtonStyle }) {
  const [run, setRun] = useState(0);
  const [out, setOut] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const play = () => {
    clearTimeout(timer.current);
    setOut(true);
    timer.current = setTimeout(() => {
      setOut(false);
      setRun((r) => r + 1);
    }, clickMs(style.click) + 500);
  };
  const live = `on ${motionClasses(style)}${out ? ' out' : ''}`;
  const mist = style.aura
    ? 'has-[.gb:hover]:ring-2 has-[.gb:hover]:ring-ghost-400/70 has-[.gb:hover]:ring-inset'
    : '';
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {BACKDROPS.map((b) => (
        <figure
          key={b.label}
          aria-label={b.label}
          onMouseEnter={() => setRun((r) => r + 1)}
          className={`relative h-28 overflow-hidden rounded-xl border border-zinc-200 transition dark:border-zinc-800 ${b.className} ${mist}`}
        >
          <div aria-hidden="true" className="flex flex-col gap-2 p-3 pr-16">
            <div className={`h-2 w-11/12 rounded-full ${b.line}`} />
            <div className={`h-2 w-3/4 rounded-full ${b.line}`} />
            <div className={`h-2 w-5/6 rounded-full ${b.line}`} />
          </div>
          <button
            type="button"
            aria-label={`Play on the ${b.label.toLowerCase()}`}
            onClick={play}
            className="absolute top-2 right-2 rounded-full outline-none"
          >
            <ButtonPreview key={run} style={style} className={live} />
          </button>
          <figcaption className={`absolute bottom-1.5 left-3 text-[11px] ${b.text}`}>
            {b.label}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function MotionSelect<K extends string>(props: {
  label: string;
  keys: readonly K[];
  labels: Record<Exclude<K, 'none'>, { label: string }>;
  value: K;
  onChange(k: K): void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <label htmlFor={id} className="text-zinc-600 dark:text-zinc-300">
        {props.label}
      </label>
      <select
        id={id}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value as K)}
        className={field}
      >
        {props.keys.map((k) => (
          <option key={k} value={k}>
            {k === 'none' ? 'None' : props.labels[k as Exclude<K, 'none'>].label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Range(props: {
  label: string;
  value: number;
  range: readonly [number, number];
  unit: string;
  scale?: number;
  /** Finer steps than 1 (e.g. 0.5 px); shown with one decimal. */
  step?: number;
  disabled?: boolean;
  onChange(n: number): void;
}) {
  const id = useId();
  const k = props.scale ?? 1;
  const shown = props.step ? Math.round(props.value * k * 10) / 10 : Math.round(props.value * k);
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <label htmlFor={id} className="text-zinc-600 dark:text-zinc-300">
        {props.label}
      </label>
      <span className="flex items-center gap-2">
        <input
          id={id}
          type="range"
          min={props.range[0] * k}
          max={props.range[1] * k}
          step={props.step}
          value={shown}
          disabled={props.disabled}
          onChange={(e) => props.onChange(e.target.valueAsNumber / k)}
          className="w-28 accent-ghost-500"
        />
        <span className="w-11 text-right text-xs text-zinc-500 tabular-nums">
          {shown}
          {props.unit}
        </span>
      </span>
    </div>
  );
}

export function Group(props: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-zinc-200/80 p-3 dark:border-zinc-800">
      <legend className="px-1 font-medium text-xs text-zinc-500 uppercase tracking-wide">
        {props.title}
      </legend>
      {props.children}
    </fieldset>
  );
}

function ShadowFields(props: { label: string; value: Shadow; onChange(s: Shadow): void }) {
  const { label, value, onChange } = props;
  return (
    <>
      <ColorField
        label={label}
        alpha
        value={value.color}
        onChange={(color) => onChange({ ...value, color })}
      />
      <Range
        label={`${label} blur`}
        unit="px"
        range={LIMITS.blur}
        value={value.blur}
        onChange={(blur) => onChange({ ...value, blur })}
      />
      <Range
        label={`${label} offset`}
        unit="px"
        range={LIMITS.y}
        value={value.y}
        onChange={(y) => onChange({ ...value, y })}
      />
    </>
  );
}

/** Settings → Appearance: how the ghost button looks, for all sites or one site. */
export function ButtonStyleCard(props: {
  ui: Settings['ui'];
  setUi(ui: Partial<Settings['ui']>): void;
  site?: Site;
}) {
  const { ui, setUi, site } = props;
  const glyphId = useId();
  const override = site && ui.siteButtonStyles[site.id];
  const value = override || ui.buttonStyle;
  const setOverride = (s?: ButtonStyle) => {
    if (!site) return;
    const { [site.id]: _, ...rest } = ui.siteButtonStyles;
    setUi({ siteButtonStyles: s ? { ...rest, [site.id]: s } : rest });
  };
  const onChange = (s: ButtonStyle) => (site ? setOverride(s) : setUi({ buttonStyle: s }));
  const set = (p: Partial<ButtonStyle>) => onChange({ ...value, ...p });
  const isDefault = JSON.stringify(value) === JSON.stringify(DEFAULT_BUTTON_STYLE);
  const char = value.glyph.kind === 'char';
  return (
    <div className={card}>
      <style>{BUTTON_CSS}</style>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-medium">Look</h3>
          <p className="text-sm text-zinc-500">
            Make the ghost button stand out on the site's theme and thumbnails. Start from a preset,
            then fine-tune it. Hover a preview to see its glow, click it to see it ghostify.
          </p>
        </div>
        {!isDefault && (!site || override) && (
          <button type="button" className={btnQuiet} onClick={() => onChange(DEFAULT_BUTTON_STYLE)}>
            <RotateCcw className="size-4" /> Reset
          </button>
        )}
      </div>
      {site && (
        <div className="mt-3">
          <OwnSwitch
            site={site}
            noun="look"
            on={!!override}
            onChange={(on) => setOverride(on ? ui.buttonStyle : undefined)}
          />
        </div>
      )}
      <fieldset
        disabled={!!site && !override}
        className="mt-4 flex min-w-0 flex-col gap-4 transition disabled:opacity-50"
      >
        <Preview style={value} />
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Presets</legend>
          {PRESETS.map((p) => {
            const on = hasLook(value, p.look);
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={on}
                onClick={() => set(p.look)}
                className={`inline-flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm transition ${
                  on
                    ? 'border-ghost-400 bg-ghost-50 text-ghost-700 dark:border-ghost-600 dark:bg-ghost-900/40 dark:text-ghost-200'
                    : 'border-zinc-200 hover:border-ghost-300 dark:border-zinc-700'
                }`}
              >
                <ButtonPreview
                  style={{ ...value, ...p.look, size: 24, opacity: 1 }}
                  className="pointer-events-none"
                />
                {p.label}
              </button>
            );
          })}
        </fieldset>
        <div className="grid gap-3 md:grid-cols-2">
          <Group title="Shape">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={glyphId} className="text-zinc-600 dark:text-zinc-300">
                Glyph
              </label>
              <select
                id={glyphId}
                value={value.glyph.kind === 'char' ? 'emoji' : value.glyph.id}
                onChange={(e) =>
                  set({
                    glyph: e.target.value === 'emoji' ? EMOJI_GHOST : art(e.target.value as ArtId),
                  })
                }
                className={field}
              >
                {ART_IDS.map((id) => (
                  <option key={id} value={id}>
                    {ART[id].label}
                  </option>
                ))}
                <option value="emoji">👻 Emoji</option>
              </select>
            </div>
            <Range
              label="Size"
              unit="px"
              range={LIMITS.size}
              value={value.size}
              onChange={(size) => set({ size })}
            />
            <Range
              label="Roundness"
              unit="%"
              range={LIMITS.radius}
              value={value.radius}
              onChange={(radius) => set({ radius })}
            />
            <Range
              label="Resting opacity"
              unit="%"
              scale={100}
              range={LIMITS.opacity}
              value={value.opacity}
              onChange={(opacity) => set({ opacity })}
            />
          </Group>
          <Group title="Background">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-zinc-600 dark:text-zinc-300">Gradient</span>
              <Switch
                checked={value.gradient}
                label="Gradient"
                onChange={(gradient) => set({ gradient })}
              />
            </div>
            <ColorField
              label={value.gradient ? 'From' : 'Color'}
              alpha
              value={value.fill}
              onChange={(fill) => set({ fill })}
            />
            <ColorField
              label="To"
              alpha
              disabled={!value.gradient}
              value={value.fill2}
              onChange={(fill2) => set({ fill2 })}
            />
            <Range
              label="Angle"
              unit="°"
              range={LIMITS.angle}
              disabled={!value.gradient}
              value={value.angle}
              onChange={(angle) => set({ angle })}
            />
          </Group>
          <Group title="Ghost and border">
            <ColorField
              label="Ghost"
              disabled={char}
              value={value.icon}
              onChange={(icon) => set({ icon })}
            />
            <ColorField
              label="Face"
              disabled={char}
              value={value.face}
              onChange={(face) => set({ face })}
            />
            <ColorField
              label="Border"
              alpha
              value={value.border}
              onChange={(border) => set({ border })}
            />
            <Range
              label="Border width"
              unit="px"
              range={LIMITS.borderWidth}
              value={value.borderWidth}
              onChange={(borderWidth) => set({ borderWidth })}
            />
          </Group>
          <Group title="Shadows and glow">
            <ShadowFields
              label="Outer shadow"
              value={value.outer}
              onChange={(outer) => set({ outer })}
            />
            <ShadowFields
              label="Inner shadow"
              value={value.inner}
              onChange={(inner) => set({ inner })}
            />
            <ColorField label="Hover glow" value={value.glow} onChange={(glow) => set({ glow })} />
          </Group>
          <Group title="Motion">
            <MotionSelect<HoverMotion>
              label="Hover animation"
              keys={HOVER_MOTIONS}
              labels={HOVER}
              value={value.hover}
              onChange={(hover) => set({ hover })}
            />
            <MotionSelect<ClickMotion>
              label="Click animation"
              keys={CLICK_MOTIONS}
              labels={CLICK}
              value={value.click}
              onChange={(click) => set({ click })}
            />
            <div className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block text-zinc-600 dark:text-zinc-300">Item mist</span>
                <span className="text-xs text-zinc-500">
                  The item glows while you hover the button and fades when ghostified.
                </span>
              </span>
              <Switch checked={value.aura} label="Item mist" onChange={(aura) => set({ aura })} />
            </div>
          </Group>
        </div>
      </fieldset>
    </div>
  );
}
