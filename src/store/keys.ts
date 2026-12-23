import { shortItemId } from 'feedgrab';

/** The key a post is stored under: its host and feedgrab's id. */
export const itemKey = (host: string, id: string) => `${host}:${id}`;

/** The host and id of a key (hosts have no colon). */
export function splitKey(key: string): { host: string; id: string } {
  const i = key.indexOf(':');
  return { host: key.slice(0, i), id: key.slice(i + 1) };
}

/** An id as feedgrab gave it before 0.16 (32 bits); long ids start with it. */
export const isShortId = (id: string): boolean => shortItemId(id) === id;

/** The key of the same post under its short id. */
export function shortKey(key: string): string {
  const { host, id } = splitKey(key);
  return itemKey(host, shortItemId(id));
}
