import { browser } from 'wxt/browser';
import { BackupSettings } from './BackupSettings';
import { GhostMark } from './GhostIcon';
import { card } from './kit';
import { ResetSettings } from './ResetSettings';
import { StorageSettings } from './StorageSettings';
import { Switch } from './Switch';
import { UpgradeSettings } from './UpgradeSettings';
import { useSettings } from './useSettings';

const AUTHOR = 'Fayaz Ahmed';
const REPO = 'https://github.com/SweaDev/ghostify';

/** Defaults for saving the open page from the popup. */
function PageSettings() {
  const [settings, save] = useSettings();
  if (!settings) return null;
  const on = settings.page.captureOffline;
  return (
    <section className={`${card} flex items-start gap-3`}>
      <div className="flex-1">
        <h3 className="font-semibold">Saving the open page</h3>
        <p className="text-sm text-zinc-500">
          Keep an offline copy of the page's article when you save it from the popup. You can still
          change it on the page card each time.
        </p>
      </div>
      <Switch
        checked={on}
        label="Offline copy by default"
        onChange={(v) => save({ ...settings, page: { ...settings.page, captureOffline: v } })}
      />
    </section>
  );
}

/** `sub` is what the address asks for: `upgrades` scrolls to them. */
export function GeneralSettings({ sub }: { sub?: string }) {
  const { version } = browser.runtime.getManifest();
  return (
    <div className="flex flex-col gap-4">
      <PageSettings />
      <UpgradeSettings focus={sub === 'upgrades'} />
      <BackupSettings />
      <StorageSettings />
      <ResetSettings />
      <section className={`${card} flex flex-col gap-4`}>
        <div className="flex items-center gap-3">
          <GhostMark className="size-12 drop-shadow-sm" />
          <div>
            <h3 className="font-semibold text-lg">About Ghostify</h3>
            <p className="text-sm text-zinc-500">Version {version}</p>
          </div>
        </div>
        <p className="text-sm text-zinc-600 leading-relaxed dark:text-zinc-300">
          Ghostify hides feed posts you've seen or don't want right now, and keeps them so you can
          read them later, snooze them, and filter or search them, with optional AI that runs in
          your browser or with your own provider.
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-zinc-100 border-t pt-4 text-sm dark:border-zinc-800">
          <dt className="text-zinc-500">Author</dt>
          <dd className="font-medium">{AUTHOR}</dd>
          <dt className="text-zinc-500">Repository</dt>
          <dd>
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              className="break-all font-medium text-ghost-600 hover:underline dark:text-ghost-300"
            >
              {REPO.replace('https://', '')}
            </a>
          </dd>
        </dl>
      </section>
    </div>
  );
}
