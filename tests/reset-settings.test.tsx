import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { storage } from 'wxt/utils/storage';
import { db } from '@/src/store/db';
import { ghostify } from '@/src/store/items';
import { deleteSnapshot, listSnapshots } from '@/src/store/snapshots';
import { BackupSettings } from '@/src/ui/BackupSettings';
import { ResetSettings } from '@/src/ui/ResetSettings';

const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const draft = { host: 'dev.to', siteId: 'devto', view: 'any' as const, excerpt: '' };

beforeEach(async () => {
  vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '7.0.0' } as never);
  await Promise.all(db.tables.map((t) => t.clear()));
  for (const s of await listSnapshots()) await deleteSnapshot(s.id);
  await ghostify({ ...draft, id: 'a', title: 'A' });
  await db.secrets.add({ id: 'openai', value: 'sk' });
  await storage.setItem('local:settings', { ui: { semantic: true } });
});
afterEach(cleanup);

describe('ResetSettings', () => {
  it('does nothing when the confirm is cancelled', async () => {
    window.confirm = () => false;
    render(<ResetSettings />);
    await click(screen.getByRole('button', { name: 'Reset settings and data' }));
    expect(await db.items.count()).toBe(1);
    expect(await storage.getItem('local:settings')).not.toBeNull();
    expect(await listSnapshots()).toHaveLength(0);
  });

  it('Reset preferences keeps API keys, items and AI settings', async () => {
    await storage.setItem('local:settings', { ui: { semantic: true }, ai: { enabled: true } });
    window.confirm = () => true;
    render(<ResetSettings />);
    await click(screen.getByRole('button', { name: 'Reset preferences' }));
    await screen.findByText(/Ghostify is reset/);
    const s = await storage.getItem<{ ui: { semantic: boolean }; ai: { enabled: boolean } }>(
      'local:settings',
    );
    expect(s?.ui.semantic).toBe(false);
    expect(s?.ai.enabled).toBe(true);
    expect(await db.secrets.count()).toBe(1);
    expect(await db.items.count()).toBe(1);
  });

  it('Reset settings keeps items; the snapshot list names the reset', async () => {
    window.confirm = () => true;
    render(
      <>
        <BackupSettings />
        <ResetSettings />
      </>,
    );
    await click(screen.getByRole('button', { name: 'Reset settings' }));
    await screen.findByText(/Ghostify is reset/);
    expect(await storage.getItem('local:settings')).toBeNull();
    expect(await db.secrets.count()).toBe(0);
    expect(await db.items.count()).toBe(1);
    await screen.findByText(/Before a factory reset · v7\.0\.0 · 1 items/);
  });

  it('Reset settings and data deletes items too', async () => {
    window.confirm = () => true;
    render(<ResetSettings />);
    await click(screen.getByRole('button', { name: 'Reset settings and data' }));
    await screen.findByText(/Ghostify is reset/);
    expect(await storage.getItem('local:settings')).toBeNull();
    expect(await db.items.count()).toBe(0);
    expect(await listSnapshots()).toHaveLength(1);
  });
});
