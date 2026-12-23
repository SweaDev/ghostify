/** A plain object (not null, not an array). */
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** A host without its leading `www.`. */
export const bareHost = (host: string): string => host.replace(/^www\./, '');

/** `u` (resolved against `base`) as an absolute http(s) URL, or undefined. */
export function safeUrl(u: unknown, base?: string): string | undefined {
  if (typeof u !== 'string' || !u) return undefined;
  try {
    const url = new URL(u, base);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** A server's URL without trailing slashes, to add a path to. */
export const withoutSlash = (url: string): string => url.replace(/\/+$/, '');

/** The message of anything thrown. */
export const errorText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** `f`, called at most once per `ms`: calls that come sooner are dropped. */
export function atMostEvery<A extends unknown[]>(ms: number, f: (...args: A) => void) {
  let last = 0;
  return (...args: A): void => {
    if (Date.now() - last < ms) return;
    last = Date.now();
    f(...args);
  };
}

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/**
 * Runs jobs one after another, so read-modify-write changes to one stored value never overwrite each
 * other. Where the browser has Web Locks, `name` is shared by every page of the extension and its
 * background; else the order holds within this one. A failed job doesn't stop the next. A job must
 * not wait for another job of the same name.
 */
export function serializer(name: string): <T>(job: () => Promise<T>) => Promise<T> {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(job: () => Promise<T>): Promise<T> => {
    const locks = globalThis.navigator?.locks;
    if (locks) return locks.request(`ghostify:${name}`, job) as Promise<T>;
    const run = last.then(job);
    last = run.catch(() => {});
    return run;
  };
}

/** `p`, or a rejection with the signal's reason as soon as it aborts (`p` itself goes on). */
export function abortable<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return p;
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    if (signal.aborted) return abort();
    signal.addEventListener('abort', abort, { once: true });
    p.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}
