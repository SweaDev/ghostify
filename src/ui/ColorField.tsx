import { useId } from 'react';

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, '0');

/** A color picker for `#rrggbb`, with an opacity slider that adds `aa` when `alpha` is set. */
export function ColorField(props: {
  label: string;
  value: string;
  onChange(v: string): void;
  alpha?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const rgb = props.value.slice(0, 7);
  const a = props.value.length === 9 ? Number.parseInt(props.value.slice(7), 16) / 255 : 1;
  const set = (c: string, op: number) => props.onChange(op < 1 ? `${c}${hex2(op * 255)}` : c);
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <label htmlFor={id} className="text-zinc-600 dark:text-zinc-300">
        {props.label}
      </label>
      <span className="flex items-center gap-2">
        {props.alpha && (
          <>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(a * 100)}
              disabled={props.disabled}
              aria-label={`${props.label} opacity`}
              onChange={(e) => set(rgb, e.target.valueAsNumber / 100)}
              className="w-20 accent-ghost-500"
            />
            <span className="w-9 text-right text-xs text-zinc-500 tabular-nums">
              {Math.round(a * 100)}%
            </span>
          </>
        )}
        <input
          id={id}
          type="color"
          value={rgb}
          disabled={props.disabled}
          onChange={(e) => set(e.target.value, a)}
          className="h-7 w-9 cursor-pointer rounded-md border border-zinc-200 bg-transparent p-0.5 disabled:cursor-default dark:border-zinc-700"
        />
      </span>
    </div>
  );
}
