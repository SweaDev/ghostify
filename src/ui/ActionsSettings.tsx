import { ArrowDown, ArrowUp, Copy, Ellipsis, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { type CSSProperties, useId, useState } from 'react';
import type { Params } from '../actions/define';
import { ATOMIC_ACTIONS, paramsFor } from '../actions/registry';
import { BUTTON_CSS, glyphSvg, LABEL_CSS, labelVars, styleVars } from '../look/button-look';
import {
  ACTION_LIMITS,
  type ActionSettings,
  type ActionStep,
  builtinAction,
  GHOSTIFY,
  MAX_LABEL,
  MAX_TRAY,
  type TopAction,
} from '../store/actions';
import type { ButtonStyle } from '../store/button-style';
import { feedKey, ofFeeds } from '../store/feed-key';
import { BUTTON, resolveGlyph } from '../store/glyph';
import type { LabelStyle } from '../store/label-style';
import { labelFor, styleFor } from '../store/settings';
import { type TabDef, targetTabs } from '../store/tabs';
import { ActionIcon } from './ActionMenu';
import { GlyphPicker } from './GlyphPicker';
import { IconButton } from './IconButton';
import { btn, btnQuiet, card, field } from './kit';
import { type OrderEntry, OrderList, shift } from './OrderList';
import { OwnSwitch, ownList, ScopePicker, scopedValue, useScope } from './SiteScope';
import { Switch } from './Switch';
import { shortLabel } from './short-label';
import { useSettings } from './useSettings';
import { useSites } from './useSites';

const ATOMS = [...ATOMIC_ACTIONS.values()];

function Num(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange(n: number): void;
}) {
  const id = useId();
  return (
    <span className="flex items-center justify-between gap-3 text-sm">
      <label htmlFor={id} className="text-zinc-600 dark:text-zinc-300">
        {props.label}
      </label>
      <input
        id={id}
        type="number"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) props.onChange(Math.min(props.max, Math.max(props.min, n)));
        }}
        className={`${field} w-24`}
      />
    </span>
  );
}

/** A tab option's choices; a tab that is gone stays listed, so the select shows it. */
const optionsOf = (tabs: TabDef[], value: string) => [
  ...tabs.map((t) => ({ value: t.id as string, label: t.label })),
  ...(tabs.some((t) => t.id === value) ? [] : [{ value, label: 'A deleted tab (Ghostified)' }]),
];

/** One step: its atomic action, options, and whether the next step waits for it. */
function StepRow(props: {
  step: ActionStep;
  /** The tabs a `tab` option offers. */
  tabs: TabDef[];
  index: number;
  count: number;
  onChange(s: ActionStep): void;
  onMove(by: number): void;
  onRemove(): void;
}) {
  const { step, index } = props;
  const atom = ATOMIC_ACTIONS.get(step.atomic);
  const params = atom ? paramsFor(atom, step.params) : {};
  const setParam = (k: string, v: string | number) =>
    props.onChange({ ...step, params: { ...params, [k]: v } as Params });
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 p-2 text-sm dark:border-zinc-700">
      <span className="w-5 text-right text-zinc-400">{index + 1}.</span>
      <span className="min-w-40 flex-1">
        <span className="block font-medium">{atom?.label ?? `Unknown: ${step.atomic}`}</span>
        {atom && <span className="block text-xs text-zinc-500">{atom.description}</span>}
      </span>
      {atom &&
        Object.entries(atom.params ?? {}).map(([k, spec]) =>
          spec.type === 'select' || spec.type === 'tab' ? (
            <select
              key={k}
              aria-label={`${atom.label}: ${spec.label}`}
              value={String(params[k])}
              onChange={(e) => setParam(k, e.target.value)}
              className={field}
            >
              {(spec.type === 'tab'
                ? optionsOf(props.tabs, String(params[k]))
                : (spec.options ?? [])
              ).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : (
            <label key={k} className="flex items-center gap-1">
              <span className="text-zinc-500">{spec.label}</span>
              <input
                type={spec.type === 'number' ? 'number' : 'text'}
                aria-label={`${atom.label}: ${spec.label}`}
                min={spec.min}
                max={spec.max}
                step="any"
                value={params[k]}
                onChange={(e) =>
                  setParam(k, spec.type === 'number' ? Number(e.target.value) : e.target.value)
                }
                className={`${field} w-20`}
              />
            </label>
          ),
        )}
      <select
        aria-label={`Step ${index + 1}: when`}
        value={step.wait ? 'wait' : 'bg'}
        onChange={(e) => props.onChange({ ...step, wait: e.target.value === 'wait' })}
        className={field}
      >
        <option value="wait">Wait for it</option>
        <option value="bg">In background</option>
      </select>
      <span className="flex">
        <IconButton label={`Move step ${index + 1} up`} onClick={() => props.onMove(-1)}>
          <ArrowUp className="size-4" />
        </IconButton>
        <IconButton label={`Move step ${index + 1} down`} onClick={() => props.onMove(1)}>
          <ArrowDown className="size-4" />
        </IconButton>
        <IconButton label={`Remove step ${index + 1}`} onClick={props.onRemove}>
          <Trash2 className="size-4" />
        </IconButton>
      </span>
    </li>
  );
}

function ActionCard(props: {
  action: TopAction;
  tabs: TabDef[];
  /** The ghost button's look, which the glyph shows in. */
  look: ButtonStyle;
  onChange(a: TopAction): void;
  onDuplicate(): void;
  onDelete(): void;
}) {
  const { action } = props;
  const [open, setOpen] = useState(false);
  const builtin = builtinAction(action.id);
  const main = action.id === GHOSTIFY;
  const setSteps = (steps: ActionStep[]) => props.onChange({ ...action, steps });
  const changed = builtin && JSON.stringify(builtin) !== JSON.stringify(action);
  return (
    <li className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-2">
        <Switch
          checked={action.enabled}
          label={`${action.label} on`}
          onChange={(on) => !main && props.onChange({ ...action, enabled: on })}
        />
        <GlyphPicker
          label={`${action.label} glyph`}
          value={action.glyph}
          look={props.look}
          allowButton
          colors
          onChange={(glyph) => props.onChange({ ...action, glyph })}
        />
        <input
          aria-label="Action label"
          value={action.label}
          maxLength={MAX_LABEL}
          onChange={(e) => props.onChange({ ...action, label: e.target.value })}
          className={`${field} w-44`}
        />
        <span className="text-xs text-zinc-500">
          {main ? 'The ghost button' : builtin ? 'Built in' : 'Yours'} · {action.steps.length}{' '}
          {action.steps.length === 1 ? 'step' : 'steps'}
        </span>
        <span className="ml-auto flex items-center gap-1">
          <button
            type="button"
            className={btnQuiet}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Done' : 'Edit steps'}
          </button>
          <IconButton label={`Duplicate ${action.label}`} onClick={props.onDuplicate}>
            <Copy className="size-4" />
          </IconButton>
          {builtin ? (
            changed && (
              <IconButton
                label={`Reset ${builtin.label} to default`}
                onClick={() => props.onChange(builtin)}
              >
                <RotateCcw className="size-4" />
              </IconButton>
            )
          ) : (
            <IconButton label={`Delete ${action.label}`} onClick={props.onDelete}>
              <Trash2 className="size-4" />
            </IconButton>
          )}
        </span>
      </div>
      {open && (
        <div className="mt-3 flex flex-col gap-2">
          <ol className="flex flex-col gap-1.5">
            {action.steps.map((s, i) => (
              <StepRow
                // biome-ignore lint/suspicious/noArrayIndexKey: steps have no ids and may repeat
                key={i}
                step={s}
                tabs={props.tabs}
                index={i}
                count={action.steps.length}
                onChange={(n) => setSteps(action.steps.map((x, j) => (j === i ? n : x)))}
                onMove={(by) => setSteps(shift(action.steps, i, by))}
                onRemove={() => setSteps(action.steps.filter((_, j) => j !== i))}
              />
            ))}
          </ol>
          {!action.steps.length && (
            <p className="text-sm text-zinc-500">No steps: this action does nothing yet.</p>
          )}
          <select
            aria-label={`Add a step to ${action.label}`}
            value=""
            onChange={(e) => {
              const a = ATOMIC_ACTIONS.get(e.target.value);
              if (a)
                setSteps([
                  ...action.steps,
                  { atomic: a.id, wait: true, ...(a.params && { params: paramsFor(a) }) },
                ]);
            }}
            className={`${field} self-start`}
          >
            <option value="">Add a step…</option>
            {ATOMS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-zinc-500">
            Steps run in order. A step “in background” starts and the next one runs at once. With no
            Hide step the item stays on the site with this action’s button pinned on it, and running
            the action again removes it.
          </p>
        </div>
      )}
    </li>
  );
}

/** The tray as it shows on a page; the first label stays shown so its look can be seen. */
function TrayPreview(props: { actions: TopAction[]; label: LabelStyle; look: ButtonStyle }) {
  if (!props.actions.length)
    return <p className="text-sm text-zinc-500">The tray is empty: a long press does nothing.</p>;
  return (
    <div
      role="img"
      aria-label="Tray preview"
      className={`flex flex-wrap items-end gap-1.5 rounded-xl bg-zinc-100 p-3 pt-9 dark:bg-zinc-900 ${
        props.label.show ? '' : 'nolabels'
      }`}
      style={{ ...styleVars(props.look), ...labelVars(props.label) } as CSSProperties}
    >
      <style>{BUTTON_CSS + LABEL_CSS}</style>
      {props.actions.map((a, i) => (
        <span key={a.id} className={i ? 'slot' : 'slot show'}>
          <span className="lbl">{a.label}</span>
          <span
            className="gb inline-block"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: glyphSvg escapes a character glyph
            dangerouslySetInnerHTML={{ __html: glyphSvg(resolveGlyph(a.glyph, props.look.glyph)) }}
          />
        </span>
      ))}
    </div>
  );
}

/** The popup's page buttons as they show: three, then More with the rest. */
function PopupPreview({ actions }: { actions: TopAction[] }) {
  if (!actions.length)
    return <p className="mt-3 text-sm text-zinc-500">No buttons: the popup shows the page only.</p>;
  const shown = actions.length > 3 ? actions.slice(0, 3) : actions;
  const more = actions.slice(shown.length);
  return (
    <div
      role="img"
      aria-label="Popup buttons preview"
      className="mt-3 grid w-[388px] max-w-full gap-1 rounded-xl bg-zinc-100 p-2 dark:bg-zinc-900"
      style={{ gridTemplateColumns: `repeat(${shown.length + (more.length ? 1 : 0)}, 1fr)` }}
    >
      {shown.map((a) => {
        const s = shortLabel(a.label);
        return (
          <span key={a.id} title={s.title} className={PREVIEW_SLOT}>
            <ActionIcon action={a} className="size-3.5 shrink-0" />
            <span className="truncate">{s.text}</span>
          </span>
        );
      })}
      {more.length > 0 && (
        <span title={more.map((a) => a.label).join(', ')} className={PREVIEW_SLOT}>
          <Ellipsis className="size-3.5 shrink-0" />
          <span>More</span>
        </span>
      )}
    </div>
  );
}

const PREVIEW_SLOT =
  'flex h-[34px] min-w-0 items-center justify-center gap-1 rounded-lg border border-zinc-200 bg-white px-0.5 font-medium text-[11px] dark:border-zinc-700 dark:bg-zinc-950';

export function ActionsSettings() {
  const [settings, update] = useSettings();
  const sites = useSites();
  const { scope, pickSite, pickFeed } = useScope(sites);
  if (!settings) return null;
  const acts = settings.actions;
  const set = (p: Partial<ActionSettings>) => update({ ...settings, actions: { ...acts, ...p } });
  const setAction = (a: TopAction) => set({ list: acts.list.map((x) => (x.id === a.id ? a : x)) });
  const ownTray = scopedValue(
    { all: acts.tray, sites: acts.siteTrays, feeds: acts.feedTrays },
    scope,
    ({ all, sites, feeds }) =>
      set({
        tray: all ?? acts.tray,
        siteTrays: sites ?? acts.siteTrays,
        feedTrays: feeds ?? acts.feedTrays,
      }),
  );
  const tray = ownTray.value;
  /** The site and feed trays without an action. */
  const without = (trays: Record<string, string[]>, id: string) =>
    Object.fromEntries(Object.entries(trays).map(([k, t]) => [k, t.filter((x) => x !== id)]));
  const byId = (id: string) => acts.list.find((a) => a.id === id);
  const trayActions = tray.map(byId).filter((a): a is TopAction => !!a?.enabled);
  /** Entries of an ordered list of action ids, and the enabled actions it doesn't have. */
  const entries = (ids: string[]): OrderEntry[] =>
    ids.map((id) => {
      const a = byId(id);
      return { id, label: a?.label ?? id, note: a && !a.enabled ? 'turned off' : undefined };
    });
  const addable = (ids: string[]) =>
    entries(acts.list.filter((a) => a.enabled && !ids.includes(a.id)).map((a) => a.id));
  const pageActions = acts.page.map(byId).filter((a): a is TopAction => !!a?.enabled);
  const L = ACTION_LIMITS;
  const label = labelFor(settings, scope.site?.id, scope.feed);
  return (
    <section className="flex flex-col gap-4">
      <div className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Actions</h2>
            <p className="text-sm text-zinc-500">
              What the ghost button, its tray and the popup’s buttons do, each made of steps.
              Turned-off actions aren’t offered anywhere.
            </p>
          </div>
          <button
            type="button"
            className={btn}
            onClick={() =>
              set({
                list: [
                  ...acts.list,
                  {
                    id: `custom-${crypto.randomUUID().slice(0, 8)}`,
                    label: 'New action',
                    enabled: true,
                    glyph: BUTTON,
                    steps: [{ atomic: 'hide', wait: true }],
                  },
                ],
              })
            }
          >
            <Plus className="size-4" /> New action
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {acts.list.map((a) => (
            <ActionCard
              key={a.id}
              action={a}
              tabs={targetTabs(settings.tabs)}
              look={settings.ui.buttonStyle}
              onChange={setAction}
              onDuplicate={() =>
                set({
                  list: [
                    ...acts.list,
                    {
                      ...a,
                      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
                      label: `${a.label} copy`.slice(0, MAX_LABEL),
                      builtin: undefined,
                    },
                  ],
                })
              }
              onDelete={() =>
                set({
                  list: acts.list.filter((x) => x.id !== a.id),
                  page: acts.page.filter((id) => id !== a.id),
                  tray: acts.tray.filter((id) => id !== a.id),
                  siteTrays: without(acts.siteTrays, a.id),
                  feedTrays: without(acts.feedTrays, a.id),
                })
              }
            />
          ))}
        </ul>
      </div>

      <section aria-label="Popup buttons" className={card}>
        <h2 className="font-semibold">Popup buttons</h2>
        <p className="mb-3 text-sm text-zinc-500">
          What the popup offers for the open page: the first three as buttons, the rest under More
          (up to {MAX_TRAY}).
        </p>
        <OrderList
          items={entries(acts.page)}
          addable={addable(acts.page)}
          noun="the popup"
          max={MAX_TRAY}
          split={acts.page.length > 3 ? 3 : undefined}
          onChange={(page) => set({ page })}
        />
        <PopupPreview actions={pageActions} />
      </section>

      <section aria-label="Long-press tray" className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Long-press tray</h2>
            <p className="text-sm text-zinc-500">
              The buttons a long press on the ghost button shows, nearest first (up to {MAX_TRAY}).
            </p>
          </div>
          <ScopePicker
            sites={sites}
            scope={scope}
            pickSite={pickSite}
            pickFeed={pickFeed}
            own={(siteId, feed) =>
              feed
                ? ownList([feedKey(siteId, feed) in acts.feedTrays && 'tray'])
                : ownList([
                    siteId in acts.siteTrays && 'tray',
                    !!Object.keys(ofFeeds(acts.feedTrays, siteId)).length && 'feed trays',
                  ])
            }
          />
        </div>
        <OwnSwitch scope={scope} noun="tray" on={ownTray.editable} onChange={ownTray.setOwn} />
        <fieldset
          disabled={!ownTray.editable}
          className="mt-3 flex flex-col gap-2 disabled:opacity-60"
        >
          <OrderList
            items={entries(tray)}
            addable={addable(tray)}
            noun="the tray"
            max={MAX_TRAY}
            onChange={ownTray.set}
          />
        </fieldset>
        <div className="mt-4">
          <TrayPreview
            actions={trayActions}
            label={label}
            look={styleFor(settings, scope.site?.id, scope.feed)}
          />
          <p className="mt-2 text-sm text-zinc-500">
            Labels and their look (colors, outline, shadow, presets) are in{' '}
            <a href="#appearance" className="text-ghost-600 hover:underline dark:text-ghost-300">
              Appearance → Labels
            </a>
            .
          </p>
        </div>
      </section>

      <div className={`${card} flex flex-col gap-3`}>
        <h2 className="font-semibold">Long press</h2>
        <Num
          label="Long press (ms)"
          value={acts.longPressMs}
          min={L.longPressMs[0]}
          max={L.longPressMs[1]}
          step={50}
          onChange={(longPressMs) => set({ longPressMs })}
        />
      </div>
    </section>
  );
}
