import type { View } from '../../sites/model';

export const VIEW_LABEL: Record<View, string> = {
  any: 'Any view',
  loggedIn: 'Logged in',
  loggedOut: 'Logged out',
};

/** Inputs and small buttons of the site page. */
export const input =
  'rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900';

export const badge = 'rounded-full px-2 py-0.5 text-xs';

export const BuiltIn = () => (
  <span className="rounded-full bg-ghost-50 px-2 py-0.5 font-normal text-ghost-700 text-xs dark:bg-ghost-900/50 dark:text-ghost-200">
    built-in
  </span>
);
