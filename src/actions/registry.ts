import type { AtomicAction, Params } from './define';

/** Builds the registry from `atomic/*.ts` modules; ids must be unique and match the file name. */
export function buildRegistry(
  modules: Record<string, { default?: AtomicAction }>,
): Map<string, AtomicAction> {
  const map = new Map<string, AtomicAction>();
  for (const [path, mod] of Object.entries(modules)) {
    const a = mod.default;
    const file = path.split('/').pop()?.replace(/\.ts$/, '');
    if (!a?.id || typeof a.run !== 'function') throw new Error(`${path}: no atomic action`);
    if (a.id !== file) throw new Error(`${path}: id "${a.id}" must match the file name`);
    if (map.has(a.id)) throw new Error(`Duplicate atomic action "${a.id}"`);
    map.set(a.id, a);
  }
  return map;
}

/** Every atomic action in `src/actions/atomic/`, by id. */
export const ATOMIC_ACTIONS = buildRegistry(
  import.meta.glob<{ default?: AtomicAction }>('./atomic/*.ts', { eager: true }),
);

export const atomicAction = (id: string) => ATOMIC_ACTIONS.get(id);

/** A step's options over the atomic action's defaults; values of the wrong type fall back. */
export function paramsFor(a: AtomicAction, given: Params = {}): Params {
  const out: Params = {};
  for (const [k, spec] of Object.entries(a.params ?? {})) {
    const v = given[k];
    if (spec.type === 'number') {
      const n = Number(v);
      out[k] =
        Number.isFinite(n) && v !== '' && v !== undefined
          ? Math.min(spec.max ?? n, Math.max(spec.min ?? n, n))
          : spec.default;
    } else if (spec.type === 'select') {
      out[k] = spec.options?.some((o) => o.value === v) ? (v as string) : spec.default;
    } else out[k] = typeof v === 'string' ? v : spec.default;
  }
  return out;
}
