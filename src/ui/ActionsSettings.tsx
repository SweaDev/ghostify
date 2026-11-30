import { ArrowDown, ArrowUp, Copy, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { type CSSProperties, useId, useState } from 'react';
import type { Params } from '../actions/define';
import { ATOMIC_ACTIONS, paramsFor } from '../actions/registry';
import {
  ACTION_LIMITS,
  type ActionSettings,
  type ActionStep,
  builtinAction,
  DEFAULT_ACTIONS,
  GHOSTIFY,
  type LabelStyle,
  MAX_LABEL,
  MAX_TRAY,
  type TopAction,
} from '../store/actions';
import { styleFor } from '../store/settings';
import { BUTTON_CSS, glyphSvg, LABEL_CSS, labelVars, styleVars } from './button-look';
import { ColorField } from './ColorField';
import { IconButton } from './ItemCard';
import { btn, btnQuiet, card, field } from './kit';
import { OwnSwitch, SiteScopePicker } from './SiteScope';
import { useSites } from './SitesSettings';
import { Switch } from './Switch';
import { useSettings } from './useSettings';

const ATOMS = [...ATOMIC_ACTIONS.values()];

/** Moves `list[i]` by `by` places (clamped). */
function shift<T>(list: T[], i: number, by: number): T[] {
  const j = Math.max(0, Math.min(list.length - 1, i + by));
  const next = [...list];
  const [x] = next.splice(i, 1);
  next.splice(j, 0, x as T);
  return next;
}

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

/** One step: its atomic action, options, and whether the next step waits for it. */
function StepRow(props: {
  step: ActionStep;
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
          spec.type === 'select' ? (
            <select
              key={k}
              aria-label={`${atom.label}: ${spec.label}`}
              value={String(params[k])}
              onChange={(e) => setParam(k, e.target.value)}
              className={field}
            >
              {spec.options?.map((o) => (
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
function TrayPreview(props: { actions: TopAction[]; label: LabelStyle; style: CSSProperties }) {
  if (!props.actions.length)
    return <p className="text-sm text-zinc-500">The tray is empty: a long press does nothing.</p>;
  return (
    <div
      role="img"
      aria-label="Tray preview"
      className={`flex flex-wrap items-end gap-1.5 rounded-xl bg-zinc-100 p-3 pt-9 dark:bg-zinc-900 ${
        props.label.show ? '' : 'nolabels'
      }`}
      style={{ ...props.style, ...(labelVars(props.label) as CSSProperties) }}
    >
      <style>{BUTTON_CSS + LABEL_CSS}</style>
      {props.actions.map((a, i) => (
        <span key={a.id} className={i ? 'slot' : 'slot show'}>
          <span className="lbl">{a.label}</span>
          <span
            className="gb inline-block"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant SVG from ghost-art
            dangerouslySetInnerHTML={{ __html: glyphSvg('ghost') }}
          />
        </span>
      ))}
    </div>
  );
}

export function ActionsSettings() {
  const [settings, update] = useSettings();
  const sites = useSites();
  const [scope, setScope] = useState('');
  if (!settings) return null;
  const acts = settings.actions;
  const set = (p: Partial<ActionSettings>) => update({ ...settings, actions: { ...acts, ...p } });
  const setAction = (a: TopAction) => set({ list: acts.list.map((x) => (x.id === a.id ? a : x)) });
  const site = sites?.find((s) => s.id === scope);
  const own = site && acts.siteTrays[site.id];
  const tray = own ?? acts.tray;
  const setTray = (ids: string[]) => {
    if (!site) return set({ tray: ids });
    set({ siteTrays: { ...acts.siteTrays, [site.id]: ids } });
  };
  const setOwn = (on: boolean) => {
    if (!site) return;
    const { [site.id]: _, ...rest } = acts.siteTrays;
    set({ siteTrays: on ? { ...rest, [site.id]: [...acts.tray] } : rest });
  };
  const byId = (id: string) => acts.list.find((a) => a.id === id);
  const trayActions = tray.map(byId).filter((a): a is TopAction => !!a?.enabled);
  const addable = acts.list.filter((a) => a.enabled && a.id !== GHOSTIFY && !tray.includes(a.id));
  const L = ACTION_LIMITS;
  const label = acts.label;
  const setLabel = (p: Partial<LabelStyle>) => set({ label: { ...label, ...p } });
  return (
    <section className="flex flex-col gap-4">
      <div className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Actions</h2>
            <p className="text-sm text-zinc-500">
              What the ghost button and the tray buttons do, each made of steps. Turned-off actions
              aren’t offered anywhere.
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
                  tray: acts.tray.filter((id) => id !== a.id),
                  siteTrays: Object.fromEntries(
                    Object.entries(acts.siteTrays).map(([k, t]) => [
                      k,
                      t.filter((id) => id !== a.id),
                    ]),
                  ),
                })
              }
            />
          ))}
        </ul>
      </div>

      <div className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Long-press tray</h2>
            <p className="text-sm text-zinc-500">
              The buttons a long press on the ghost button shows, nearest first (up to {MAX_TRAY}).
            </p>
          </div>
          <SiteScopePicker
            sites={sites}
            value={site ? scope : ''}
            onChange={setScope}
            own={(id) => (acts.siteTrays[id] ? 'own tray' : undefined)}
          />
        </div>
        {site && <OwnSwitch site={site} noun="tray" on={!!own} onChange={setOwn} />}
        <fieldset
          disabled={!!site && !own}
          className="mt-3 flex flex-col gap-2 disabled:opacity-60"
        >
          <ol className="flex flex-col gap-1">
            {tray.map((id, i) => {
              const a = byId(id);
              return (
                <li key={id} className="flex items-center gap-2 text-sm">
                  <span className="w-5 text-right text-zinc-400">{i + 1}.</span>
                  <span className="flex-1">
                    {a?.label ?? id}
                    {a && !a.enabled && <span className="text-zinc-500"> (turned off)</span>}
                  </span>
                  <IconButton
                    label={`Move ${a?.label ?? id} up`}
                    onClick={() => setTray(shift(tray, i, -1))}
                  >
                    <ArrowUp className="size-4" />
                  </IconButton>
                  <IconButton
                    label={`Move ${a?.label ?? id} down`}
                    onClick={() => setTray(shift(tray, i, 1))}
                  >
                    <ArrowDown className="size-4" />
                  </IconButton>
                  <IconButton
                    label={`Remove ${a?.label ?? id} from the tray`}
                    onClick={() => setTray(tray.filter((x) => x !== id))}
                  >
                    <Trash2 className="size-4" />
                  </IconButton>
                </li>
              );
            })}
          </ol>
          {tray.length < MAX_TRAY && addable.length > 0 && (
            <select
              aria-label="Add to the tray"
              value=""
              onChange={(e) => e.target.value && setTray([...tray, e.target.value])}
              className={`${field} self-start`}
            >
              <option value="">Add to the tray…</option>
              {addable.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          )}
        </fieldset>
        <div className="mt-4">
          <TrayPreview
            actions={trayActions}
            label={label}
            style={styleVars(styleFor(settings, site?.id)) as CSSProperties}
          />
        </div>
      </div>

      <div className={`${card} flex flex-col gap-3`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Labels</h2>
            <p className="text-sm text-zinc-500">
              Above a tray button while you hover it; on touch, the first tap shows it and the next
              runs the action. On every site.
            </p>
          </div>
          <span className="flex items-center gap-2 text-sm">
            <Switch
              checked={label.show}
              label="Show labels"
              onChange={(show) => setLabel({ show })}
            />
            Show labels
          </span>
        </div>
        <ColorField label="Text" value={label.color} onChange={(color) => setLabel({ color })} />
        <ColorField
          label="Background"
          alpha
          value={label.background}
          onChange={(background) => setLabel({ background })}
        />
        <Num
          label="Size (px)"
          value={label.size}
          min={L.size[0]}
          max={L.size[1]}
          onChange={(size) => setLabel({ size })}
        />
        <Num
          label="Weight"
          value={label.weight}
          min={L.weight[0]}
          max={L.weight[1]}
          step={100}
          onChange={(weight) => setLabel({ weight })}
        />
        <Num
          label="Corner radius (px)"
          value={label.radius}
          min={L.radius[0]}
          max={L.radius[1]}
          onChange={(radius) => setLabel({ radius })}
        />
        <button
          type="button"
          className={`${btnQuiet} self-start`}
          onClick={() => setLabel(DEFAULT_ACTIONS.label)}
        >
          <RotateCcw className="size-4" /> Reset labels
        </button>
      </div>

      <div className={`${card} flex flex-col gap-3`}>
        <h2 className="font-semibold">Inbox and long press</h2>
        <Num
          label="Items in Inbox (the first of Later)"
          value={acts.inboxSize}
          min={L.inboxSize[0]}
          max={L.inboxSize[1]}
          onChange={(inboxSize) => set({ inboxSize })}
        />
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
