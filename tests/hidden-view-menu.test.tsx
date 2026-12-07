import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { getHiddenView, setHiddenView } from '@/src/store/show-hidden';
import { HiddenViewMenu } from '@/src/ui/HiddenViewMenu';

afterEach(cleanup);

const trigger = () => screen.findByRole('button', { expanded: false });
const items = () => screen.getAllByRole('menuitemradio');

describe('HiddenViewMenu', () => {
  it('lists the three views with icon and label, and saves the one picked', async () => {
    render(<HiddenViewMenu />);
    const button = await trigger();
    expect(button.textContent).toBe('Hidden');
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    fireEvent.click(button);
    expect(screen.getByRole('menu', { name: 'Hidden posts' })).toBeTruthy();
    expect(items().map((i) => i.querySelector('.font-medium')?.textContent)).toEqual([
      'Hidden',
      'Blurred',
      'Showing hidden',
    ]);
    for (const i of items()) expect(i.querySelector('svg')).toBeTruthy();
    expect(items().map((i) => i.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']);

    fireEvent.click(screen.getByRole('menuitemradio', { name: /Blurred/ }));
    expect(screen.queryByRole('menu')).toBeNull();
    await vi.waitFor(async () => expect(await getHiddenView()).toBe('blurred'));
    expect((await trigger()).textContent).toBe('Blurred');
    expect((await trigger()).className).toContain('bg-ghost-500');

    fireEvent.click(await trigger());
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Showing hidden/ }));
    await vi.waitFor(async () => expect(await getHiddenView()).toBe('shown'));
    expect((await trigger()).textContent).toBe('Showing hidden');
  });

  it('follows a change made elsewhere', async () => {
    render(<HiddenViewMenu />);
    await trigger();
    await setHiddenView('blurred');
    await vi.waitFor(async () => expect((await trigger()).textContent).toBe('Blurred'));
  });

  it('moves with the arrow keys and closes on Escape', async () => {
    render(<HiddenViewMenu />);
    const button = await trigger();
    fireEvent.click(button);
    expect(document.activeElement).toBe(items()[0]);
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items()[1]);
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowUp' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(items()[2]);
    fireEvent.keyDown(document.activeElement as Element, { key: 'Home' });
    expect(document.activeElement).toBe(items()[0]);
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(button);
    expect(await getHiddenView()).toBe('hidden');
  });
});
