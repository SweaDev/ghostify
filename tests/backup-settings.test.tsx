import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { storage } from 'wxt/utils/storage';
import { db } from '@/src/store/db';
import { ghostify } from '@/src/store/items';
import { deleteSnapshot, listSnapshots } from '@/src/store/snapshots';
import { BackupSettings } from '@/src/ui/BackupSettings';

const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));

beforeEach(async () => {
  vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '1.8.0' } as never);
  await db.items.clear();
  for (const s of await listSnapshots()) await deleteSnapshot(s.id);
});
afterEach(cleanup);

describe('BackupSettings', () => {
  it('takes, restores and deletes snapshots', async () => {
    const draft = { host: 'dev.to', siteId: 'devto', view: 'any' as const, excerpt: '' };
    await ghostify({ ...draft, id: 'a', title: 'A' });
    window.confirm = () => true;
    render(<BackupSettings />);
    await click(screen.getByRole('button', { name: /Take snapshot/ }));
    await screen.findByText(/Taken by you · v1\.8\.0 · 1 items/);

    await ghostify({ ...draft, id: 'b', title: 'B' });
    await click(screen.getByRole('button', { name: 'Restore snapshot' }));
    await screen.findByText('Snapshot restored.');
    expect(await db.items.count()).toBe(1);
    await screen.findByText(/Before a restore · v1\.8\.0 · 2 items/);

    const [del] = screen.getAllByRole('button', { name: 'Delete snapshot' });
    await click(del as HTMLElement);
    await vi.waitFor(async () => expect(await listSnapshots()).toHaveLength(1));
  });

  it('downloads data, settings and preferences backups that Restore from file takes back', async () => {
    const files: { name: string; blob: Blob }[] = [];
    let last: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      last = b as Blob;
      return 'blob:x';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      if (last) files.push({ name: this.download, blob: last });
    });
    const draft = { host: 'dev.to', siteId: 'devto', view: 'any' as const, excerpt: '' };
    await ghostify({ ...draft, id: 'a', title: 'A' });
    await storage.setItem('local:settings', { ui: { semantic: true } });
    window.confirm = () => true;
    render(<BackupSettings />);
    for (const name of [
      /Download data backup/,
      /Download settings backup/,
      /Download preferences backup/,
    ]) {
      const n = files.length;
      await click(screen.getByRole('button', { name }));
      await vi.waitFor(() => expect(files).toHaveLength(n + 1));
      await vi.waitFor(() =>
        expect((screen.getByRole('button', { name }) as HTMLButtonElement).disabled).toBe(false),
      );
    }
    expect(files[0]?.name).toMatch(/^ghostify-data-.*\.json$/);
    expect(files[1]?.name).toMatch(/^ghostify-settings-.*\.json$/);
    expect(files[2]?.name).toMatch(/^ghostify-preferences-.*\.json$/);

    await db.items.clear();
    await storage.removeItem('local:settings');
    const input = screen.getByLabelText('Backup file') as HTMLInputElement;
    const restore = async (blob: Blob) => {
      Object.defineProperty(input, 'files', {
        configurable: true,
        value: [new File([await blob.text()], 'backup.json')],
      });
      await act(async () => void fireEvent.change(input));
    };
    await restore(files[1]?.blob as Blob);
    await screen.findByText('Settings restored.');
    expect(await storage.getItem('local:settings')).toEqual({ ui: { semantic: true } });
    expect(await db.items.count()).toBe(0);

    await restore(files[0]?.blob as Blob);
    await screen.findByText('Backup added.');
    expect(await db.items.count()).toBe(1);

    await storage.setItem('local:settings', { ui: { semantic: false }, ai: { enabled: true } });
    await restore(files[2]?.blob as Blob);
    await screen.findByText('Preferences restored.');
    const s = await storage.getItem<{ ui: { semantic: boolean }; ai: { enabled: boolean } }>(
      'local:settings',
    );
    expect(s?.ui.semantic).toBe(true);
    expect(s?.ai.enabled).toBe(true);
  });
});
