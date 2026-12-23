import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useCallback, useRef, useState } from 'react';
import { db, type GhostDraft } from '@/src/store/db';
import { ghostify } from '@/src/store/items';
import { ItemDetail } from '@/src/ui/ItemDetail';
import { useDialog, useDismiss } from '@/src/ui/layers';

function Menu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(
    ref,
    open,
    useCallback(() => setOpen(false), []),
  );
  return (
    <div ref={ref}>
      <button type="button" aria-haspopup="menu" onClick={() => setOpen(true)}>
        Open menu
      </button>
      {open && (
        <div role="menu">
          <button type="button">Item</button>
        </div>
      )}
    </div>
  );
}

function Dialog({ name, onClose }: { name: string; onClose(): void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-label={name}>
      <button type="button">First</button>
      <Menu />
      <button type="button">Last</button>
    </div>
  );
}

const pressEscape = () => fireEvent.keyDown(document.activeElement ?? document, { key: 'Escape' });
const tab = (shiftKey = false) =>
  fireEvent.keyDown(document.activeElement ?? document, { key: 'Tab', shiftKey });

afterEach(cleanup);

describe('layers', () => {
  it('Escape closes the topmost layer only, and gives focus back to what opened it', () => {
    const onClose = vi.fn();
    render(<Dialog name="A" onClose={onClose} />);
    fireEvent.click(screen.getByText('Open menu'));
    screen.getByText('Item').focus();
    pressEscape();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(screen.getByText('Open menu'));
    expect(onClose).not.toHaveBeenCalled();
    pressEscape();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('a press outside closes a menu', () => {
    render(<Menu />);
    fireEvent.click(screen.getByText('Open menu'));
    fireEvent.pointerDown(screen.getByText('Item'));
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('a dialog takes the focus, keeps Tab inside and gives the focus back', () => {
    render(<button type="button">Outside</button>);
    screen.getByText('Outside').focus();
    const { unmount } = render(<Dialog name="A" onClose={() => {}} />);
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
    screen.getByText('Last').focus();
    tab();
    expect(document.activeElement).toBe(screen.getByText('First'));
    tab(true);
    expect(document.activeElement).toBe(screen.getByText('Last'));
    screen.getByText('Outside').focus();
    tab();
    expect(document.activeElement).toBe(screen.getByText('First'));
    unmount();
    expect(document.activeElement).toBe(screen.getByText('Outside'));
  });

  it('Escape in an enlarged image leaves the viewer open', async () => {
    await db.items.clear();
    const item = await ghostify({
      id: 'img',
      host: 'x.test',
      siteId: 'x',
      view: 'any',
      title: 'A picture',
      excerpt: '',
      kind: 'image',
      image: 'https://x.test/a.png',
    } as GhostDraft);
    const onClose = vi.fn();
    render(<ItemDetail item={item} onClose={onClose} />);
    await act(async () => {});
    fireEvent.click(screen.getByLabelText('Show image'));
    expect(screen.getByRole('dialog', { name: 'Image' })).toBeTruthy();
    pressEscape();
    expect(screen.queryByRole('dialog', { name: 'Image' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    pressEscape();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
