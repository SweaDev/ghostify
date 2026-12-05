import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  type CSSProperties,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ButtonStyle } from '../store/button-style';
import {
  ART_IDS,
  art,
  BUTTON,
  type ButtonGlyph,
  type Glyph,
  isGlyphChar,
  resolveGlyph,
} from '../store/glyph';
import { BUTTON_CSS, glyphSvg, styleVars } from './button-look';
import { ColorField } from './ColorField';
import { EMOJI_FONT } from './ghost-art';
import { ART } from './glyph-art';
import { type GlyphHit, type GlyphRow, loadGlyphNames, searchGlyphs } from './glyph-search';
import { btn, btnQuiet, field } from './kit';
import { useDialogFocus } from './useDialogFocus';
import { useDismiss } from './useDismiss';

/** A glyph's name: a drawn glyph's label, a character itself, or the ghost button's. */
export const glyphName = (g: Glyph) =>
  g.kind === 'button' ? 'Same as ghost button' : g.kind === 'art' ? ART[g.id].label : g.char;

/** A glyph on a tile in the ghost button's look. */
export function GlyphTile(props: { glyph: ButtonGlyph; look: ButtonStyle; size: number }) {
  return (
    <span
      className="gb pointer-events-none inline-block shrink-0"
      style={{ ...styleVars({ ...props.look, size: props.size }), opacity: 1 } as CSSProperties}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: glyphSvg escapes a character glyph
      dangerouslySetInnerHTML={{ __html: glyphSvg(props.glyph) }}
    />
  );
}

/** Grid columns, for arrow keys. */
const COLS = 8;

/** Arrow keys move focus between a grid's buttons. */
function onGridKey(e: KeyboardEvent<HTMLElement>) {
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key];
  if (!step) return;
  const cells = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')];
  const i = cells.indexOf(document.activeElement as HTMLButtonElement);
  const next = cells[i + step];
  if (i < 0 || !next) return;
  e.preventDefault();
  next.focus();
}

const cell =
  'flex size-9 items-center justify-center rounded-lg transition hover:bg-ghost-50 focus-visible:outline-2 focus-visible:outline-ghost-500 aria-pressed:bg-ghost-100 aria-pressed:ring-2 aria-pressed:ring-ghost-400 dark:hover:bg-ghost-900/40 dark:aria-pressed:bg-ghost-900/60';

/** Ghostify's drawn glyphs (and the ghost button's own, where allowed). */
function ArtGrid(props: {
  value: Glyph;
  look: ButtonStyle;
  allowButton: boolean;
  pick(g: Glyph): void;
}) {
  const { value, look } = props;
  const options: Glyph[] = [...(props.allowButton ? [BUTTON] : []), ...ART_IDS.map(art)];
  const on = (g: Glyph) =>
    g.kind === value.kind && (g.kind !== 'art' || (value.kind === 'art' && g.id === value.id));
  return (
    <fieldset className="grid grid-cols-8 gap-1" onKeyDown={onGridKey}>
      <legend className="sr-only">Ghostify glyphs</legend>
      {options.map((g) => (
        <button
          key={g.kind === 'art' ? g.id : g.kind}
          type="button"
          aria-pressed={on(g)}
          aria-label={glyphName(g)}
          title={glyphName(g)}
          className={cell}
          onClick={() => props.pick(g)}
        >
          <GlyphTile glyph={resolveGlyph(g, look.glyph)} look={look} size={28} />
        </button>
      ))}
    </fieldset>
  );
}

/** Unicode glyphs by name, or one pasted. */
function UnicodeSearch(props: { value: Glyph; pick(c: string): void }) {
  const [rows, setRows] = useState<readonly GlyphRow[]>();
  const [query, setQuery] = useState('');
  const [paste, setPaste] = useState('');
  useEffect(() => {
    let live = true;
    void loadGlyphNames().then((r) => live && setRows(r));
    return () => {
      live = false;
    };
  }, []);
  const hits: GlyphHit[] = useMemo(() => (rows ? searchGlyphs(rows, query) : []), [rows, query]);
  const pasted = paste.trim();
  return (
    <div className="flex flex-col gap-2">
      <input
        type="search"
        aria-label="Search glyphs"
        placeholder="Search by name: star, arrow, eye…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={field}
      />
      {!rows ? (
        <p className="py-6 text-center text-sm text-zinc-500">Loading glyphs…</p>
      ) : hits.length ? (
        <fieldset className="grid max-h-56 grid-cols-8 gap-1 overflow-y-auto" onKeyDown={onGridKey}>
          <legend className="sr-only">Unicode glyphs</legend>
          {hits.map((h) => (
            <button
              key={h.char}
              type="button"
              aria-pressed={props.value.kind === 'char' && props.value.char === h.char}
              aria-label={h.name}
              title={h.name}
              className={`${cell} text-xl`}
              style={{ fontFamily: EMOJI_FONT }}
              onClick={() => props.pick(h.char)}
            >
              {h.char}
            </button>
          ))}
        </fieldset>
      ) : (
        <p className="py-6 text-center text-sm text-zinc-500">No glyph matches “{query}”.</p>
      )}
      <form
        className="flex items-center gap-2 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (isGlyphChar(pasted)) props.pick(pasted);
        }}
      >
        <input
          aria-label="Paste a glyph"
          placeholder="Or paste one"
          value={paste}
          maxLength={16}
          onChange={(e) => setPaste(e.target.value)}
          className={`${field} min-w-0 flex-1`}
        />
        <button type="submit" className={btn} disabled={!isGlyphChar(pasted)}>
          Use
        </button>
      </form>
    </div>
  );
}

/** Optional colors of a glyph's own, over the look's Ghost and Face colors. */
function GlyphColors(props: { value: ButtonGlyph; look: ButtonStyle; onChange(g: Glyph): void }) {
  const { value, look } = props;
  const own = !!value.color || (value.kind === 'art' && !!value.face);
  const plain: ButtonGlyph =
    value.kind === 'art' ? art(value.id) : { kind: 'char', char: value.char };
  return (
    <div className="flex flex-col gap-2 border-zinc-100 border-t pt-3 dark:border-zinc-800">
      <ColorField
        label="Glyph color"
        alpha
        value={value.color ?? look.icon}
        onChange={(color) => props.onChange({ ...value, color })}
      />
      {value.kind === 'art' && (
        <ColorField
          label="Face color"
          alpha
          value={value.face ?? look.face}
          onChange={(face) => props.onChange({ ...value, face })}
        />
      )}
      {own && (
        <button
          type="button"
          className={`${btnQuiet} self-start`}
          onClick={() => props.onChange(plain)}
        >
          <RotateCcw className="size-4" /> Use the look’s colors
        </button>
      )}
    </div>
  );
}

/**
 * A button showing a glyph in the ghost button's look that opens a picker: Ghostify's drawn
 * glyphs, "Same as ghost button" (with `allowButton`), and any emoji or symbol by name or pasted.
 * With `colors`, a picked glyph can have colors of its own (an emoji keeps its own).
 */
export function GlyphPicker(props: {
  /** What the glyph is for, e.g. "Later glyph". */
  label: string;
  value: Glyph;
  onChange(g: Glyph): void;
  /** The look the glyph shows in. */
  look: ButtonStyle;
  allowButton?: boolean;
  colors?: boolean;
  disabled?: boolean;
}) {
  const { value, look } = props;
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'art' | 'unicode'>(value.kind === 'char' ? 'unicode' : 'art');
  const ref = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  useDialogFocus(panel, open);
  /** A new glyph keeps the colors it can take. */
  const pick = (g: Glyph) => {
    if (g.kind === 'button' || value.kind === 'button') return props.onChange(g);
    const color = value.color && { color: value.color };
    const face = value.kind === 'art' && value.face && { face: value.face };
    props.onChange(g.kind === 'art' ? { ...g, ...color, ...face } : { ...g, ...color });
  };
  const tabBtn = (key: typeof tab, text: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === key}
      onClick={() => setTab(key)}
      className={`rounded-md px-2.5 py-1 font-medium text-sm transition ${
        tab === key
          ? 'bg-white text-ghost-700 shadow-xs dark:bg-zinc-800 dark:text-ghost-200'
          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
      }`}
    >
      {text}
    </button>
  );
  return (
    <div ref={ref} className="relative inline-block">
      <style>{BUTTON_CSS}</style>
      <button
        type="button"
        aria-label={`${props.label}: ${glyphName(value)}`}
        title={glyphName(value)}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={props.disabled}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded-lg p-1 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-ghost-500 disabled:pointer-events-none disabled:opacity-50 dark:hover:bg-zinc-800"
      >
        <GlyphTile glyph={resolveGlyph(value, look.glyph)} look={look} size={26} />
        <ChevronDown className="size-3.5 text-zinc-400" />
      </button>
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label={props.label}
          tabIndex={-1}
          className="absolute left-0 z-30 mt-1 flex w-[21rem] flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3 shadow-xl outline-none dark:border-zinc-700 dark:bg-zinc-900"
        >
          <div
            role="tablist"
            className="flex gap-1 self-start rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-950"
          >
            {tabBtn('art', 'Ghostify')}
            {tabBtn('unicode', 'Unicode')}
          </div>
          {tab === 'art' ? (
            <ArtGrid value={value} look={look} allowButton={!!props.allowButton} pick={pick} />
          ) : (
            <UnicodeSearch value={value} pick={(c) => pick({ kind: 'char', char: c })} />
          )}
          {props.colors && value.kind !== 'button' && (
            <GlyphColors value={value} look={look} onChange={props.onChange} />
          )}
          <button type="button" className={`${btn} self-end`} onClick={close}>
            Done
          </button>
        </div>
      )}
    </div>
  );
}
