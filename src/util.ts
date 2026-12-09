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

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
