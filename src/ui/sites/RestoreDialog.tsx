import { useRef } from 'react';
import { restoreSite } from '../../sites/builtin';
import { syncFeedSettings } from '../../sites/feed-settings';
import { pageKey, type Site, type SiteProfileEntry } from '../../sites/model';
import { saveSite } from '../../sites/registry';
import { btn, btnDanger, btnPrimary } from '../kit';
import { useDialog } from '../layers';
import { badge, VIEW_LABEL } from './bits';

/** Puts a built-in site back to how it ships, with or without the pages the user added. */
export function RestoreDialog(props: {
  site: Site;
  ownPages: SiteProfileEntry[];
  onClose(): void;
}) {
  const { site, ownPages, onClose } = props;
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const restore = (keep: boolean) => {
    void saveSite(restoreSite(site, keep)).then(() => syncFeedSettings());
    onClose();
  };
  const n = ownPages.length;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Cancel restore"
        className="absolute inset-0 cursor-default bg-zinc-950/30"
        onClick={onClose}
      />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="restore-title"
        className="relative flex w-full max-w-lg flex-col gap-3 rounded-2xl bg-white p-5 text-sm shadow-2xl outline-none dark:bg-zinc-900"
      >
        <h2 id="restore-title" className="font-semibold text-base">
          Restore built-in settings?
        </h2>
        <p className="text-zinc-600 dark:text-zinc-300">
          {site.label}’s built-in pages, their selectors and the login indicator go back to how
          Ghostify ships them. The on/off switch, auto-ghostify rules and feed names stay as they
          are.
        </p>
        {n > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-zinc-600 dark:text-zinc-300">
              You added {n === 1 ? 'this page' : `these ${n} pages`} yourself:
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {ownPages.map((e) => (
                <li key={pageKey(e)} className={`${badge} bg-zinc-100 dark:bg-zinc-800`}>
                  <code>{e.profile.pathPattern}</code> · {VIEW_LABEL[e.view]}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-1 flex flex-wrap justify-end gap-2">
          <button type="button" className={btn} onClick={onClose}>
            Cancel
          </button>
          {n > 0 ? (
            <>
              <button type="button" className={btnDanger} onClick={() => restore(false)}>
                Restore, remove my pages
              </button>
              <button type="button" className={btnPrimary} onClick={() => restore(true)}>
                Restore, keep my pages
              </button>
            </>
          ) : (
            <button type="button" className={btnPrimary} onClick={() => restore(true)}>
              Restore
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
