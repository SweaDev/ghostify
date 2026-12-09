import { storage } from 'wxt/utils/storage';

/** Which Grab panel sections have their Advanced options open (by section id). A preference. */
export const grabAdvancedItem = storage.defineItem<Record<string, boolean>>('local:grabAdvanced', {
  fallback: {},
});

/** Remembers whether a section's Advanced options are open. */
export async function setAdvancedOpen(id: string, open: boolean): Promise<void> {
  await grabAdvancedItem.setValue({ ...(await grabAdvancedItem.getValue()), [id]: open });
}
