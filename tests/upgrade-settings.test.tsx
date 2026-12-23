import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { permalinkId, shortItemId } from 'feedgrab';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { registerHandlers } from '@/src/background/handlers';
import { removeAllListeners } from '@/src/messaging';
import { db } from '@/src/store/db';
import { GeneralSettings } from '@/src/ui/GeneralSettings';
import { doneKey, type Upgrade } from '@/src/upgrades/define';

const URL_ = 'https://news.test/p/1';
const older = vi.hoisted(
  (): Upgrade => ({
    version: '9.9.0',
    title: 'An older upgrade',
    about: ['What it did.'],
    needed: async () => false,
    run: async () => '',
  }),
);
vi.mock('@/src/upgrades', async (original) => {
  const m = await original<typeof import('@/src/upgrades')>();
  return { ...m, UPGRADES: [...m.UPGRADES, older] };
});

beforeEach(async () => {
  vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '10.0.0' } as never);
  await Promise.all(db.tables.map((t) => t.clear()));
  registerHandlers();
});
afterEach(() => {
  cleanup();
  removeAllListeners();
});

const box = () => screen.findByRole('region', { name: 'Upgrades' });

describe('Settings → General → Upgrades', () => {
  it('opens the latest upgrade, runs it when asked, and says when it was done', async () => {
    const id = shortItemId(permalinkId(URL_));
    await db.items.add({
      key: `news.test:${id}`,
      id,
      host: 'news.test',
      siteId: 's',
      view: 'any',
      url: URL_,
      title: 'P',
      excerpt: '',
      state: 'ghost',
      createdAt: 1,
      updatedAt: 1,
    });
    render(<GeneralSettings />);
    const region = await box();
    const [latest, old] = [...region.querySelectorAll('details')] as [
      HTMLDetailsElement,
      HTMLDetailsElement,
    ];
    expect(latest.open).toBe(true);
    expect(old.open).toBe(false);
    await within(latest).findByText('Available');
    await within(old).findByText('Not needed');
    expect(within(old).queryByRole('button', { name: 'Upgrade' })).toBeNull();
    fireEvent.click(within(latest).getByRole('button', { name: 'Upgrade' }));
    expect((await within(latest).findByRole('status')).textContent).toBe(
      '1 post upgraded. A snapshot from before is in Backups.',
    );
    await within(latest).findByText(/^Done · /);
    expect(within(latest).queryByRole('button', { name: 'Upgrade' })).toBeNull();
    expect((await db.items.toArray())[0]?.id).toBe(permalinkId(URL_));
    expect(await db.meta.get(doneKey('10.0.0'))).toBeDefined();
  });

  it('has nothing to do in a new library', async () => {
    render(<GeneralSettings />);
    expect(await within(await box()).findAllByText('Not needed')).toHaveLength(2);
  });
});

describe('Settings → General → Storage', () => {
  /** happy-dom's navigator has no `storage`. */
  const storage = (over: Partial<StorageManager>) =>
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: {
        estimate: async () => ({ usage: 3_460_300 }),
        persisted: async () => false,
        persist: async () => false,
        ...over,
      },
    });
  afterEach(() => void Reflect.deleteProperty(navigator, 'storage'));
  const contains = (v: boolean) =>
    vi.spyOn(fakeBrowser.permissions, 'contains').mockImplementation(async () => v);

  it('says what is used, and that the permission protects it', async () => {
    storage({});
    contains(true);
    render(<GeneralSettings />);
    const region = await screen.findByRole('region', { name: 'Storage' });
    expect(region.textContent).toContain('3.3 MB');
    expect(region.textContent).toContain('Protected');
    expect(within(region).queryByRole('button')).toBeNull();
  });

  it('asks the browser to keep the data where it does not yet', async () => {
    let kept = false;
    storage({
      persisted: async () => kept,
      persist: async () => {
        kept = true;
        return true;
      },
    });
    contains(false);
    render(<GeneralSettings />);
    const region = await screen.findByRole('region', { name: 'Storage' });
    expect(region.textContent).toContain('Not protected');
    fireEvent.click(within(region).getByRole('button', { name: 'Ask the browser to keep it' }));
    await within(region).findByText(/^Protected/);
  });

  it('says so when the browser refuses', async () => {
    storage({});
    contains(false);
    render(<GeneralSettings />);
    const region = await screen.findByRole('region', { name: 'Storage' });
    fireEvent.click(within(region).getByRole('button'));
    expect((await within(region).findByRole('status')).textContent).toMatch(/said no/);
    expect(region.textContent).toContain('Not protected');
  });
});
