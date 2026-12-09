import { initQueue } from '@/src/background/ai-queue';
import { registerHandlers } from '@/src/background/handlers';
import { initIndexer } from '@/src/background/indexer';
import { initSnooze } from '@/src/background/snooze';
import { syncRegistrations } from '@/src/sites/registration';
import { ensureDefaultSites, getSites, sitesItem } from '@/src/sites/registry';

export default defineBackground(() => {
  const warn = (what: string) => (e: unknown) => console.warn(`[ghostify] ${what}`, e);
  void initQueue();
  registerHandlers();
  void initSnooze().catch(warn('snooze'));
  void initIndexer().catch(warn('indexer'));

  const sync = () => void getSites().then(syncRegistrations).catch(warn('site scripts'));
  const init = () => void ensureDefaultSites().then(sync, warn('default sites'));
  browser.runtime.onInstalled.addListener(init);
  browser.runtime.onStartup.addListener(init);
  sitesItem.watch(sync);
  browser.permissions.onAdded.addListener(sync);
  browser.permissions.onRemoved.addListener(sync);
});
