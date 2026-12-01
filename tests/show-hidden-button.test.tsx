import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { getShowHidden } from '@/src/store/show-hidden';
import { ShowHiddenButton } from '@/src/ui/ShowHiddenButton';

afterEach(cleanup);

describe('ShowHiddenButton', () => {
  it('turns show hidden on and off, saying when it is on', async () => {
    render(<ShowHiddenButton />);
    fireEvent.click(await screen.findByRole('button', { name: 'Show hidden posts' }));
    const on = await screen.findByRole('button', { name: /Showing hidden/ });
    expect(on.getAttribute('aria-pressed')).toBe('true');
    expect(await getShowHidden()).toBe(true);
    fireEvent.click(on);
    await screen.findByRole('button', { name: 'Show hidden posts' });
    expect(await getShowHidden()).toBe(false);
  });
});
