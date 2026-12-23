import { browser } from 'wxt/browser';

export interface StorageState {
  /** Bytes Ghostify uses, as far as the browser says. */
  usage?: number;
  /** The browser won't clear it to free space. */
  protected: boolean;
}

/**
 * Whether the browser may clear Ghostify's data. Chrome never does for an extension with the
 * `unlimitedStorage` permission, although `persisted()` says false there; Firefox goes by
 * `persisted()` alone.
 */
export async function readStorage(): Promise<StorageState> {
  const s = navigator.storage;
  const [estimate, persisted, unlimited] = await Promise.all([
    s?.estimate?.().catch(() => undefined),
    s?.persisted?.().catch(() => false),
    import.meta.env.BROWSER === 'firefox'
      ? false
      : browser.permissions
          .contains({ permissions: ['unlimitedStorage'] as never })
          .catch(() => false),
  ]);
  return {
    ...(estimate?.usage !== undefined && { usage: estimate.usage }),
    protected: !!persisted || !!unlimited,
  };
}
