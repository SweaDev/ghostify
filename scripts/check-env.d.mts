/** Whether `version` (x.y.z) is in `range`: `^x.y.z` and `>=x.y.z` parts joined by `||`. */
export function satisfies(version: string, range: string): boolean;

/** The problems with these versions against `engines` (empty when all is fine). */
export function problems(
  engines: { node?: string; bun?: string },
  versions: { node: string; bun?: string },
): string[];
