import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { DEFAULT_BUTTON_STYLE } from '@/src/store/button-style';
import { art, BUTTON, type Glyph } from '@/src/store/glyph';
import { GlyphPicker } from '@/src/ui/GlyphPicker';

afterEach(cleanup);

function Harness(props: { initial: Glyph; allowButton?: boolean; colors?: boolean }) {
  const [g, setG] = useState(props.initial);
  return (
    <>
      <GlyphPicker
        label="Later glyph"
        value={g}
        onChange={setG}
        look={DEFAULT_BUTTON_STYLE}
        allowButton={props.allowButton}
        colors={props.colors}
      />
      <output data-testid="value">{JSON.stringify(g)}</output>
      <p>Outside</p>
    </>
  );
}
const value = () => JSON.parse(screen.getByTestId('value').textContent ?? '') as Glyph;
const trigger = () => screen.getByRole('button', { name: /^Later glyph:/ });
const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));

describe('glyph picker', () => {
  it('names the glyph and picks a drawn one, or the ghost button’s', async () => {
    render(<Harness initial={art('later')} allowButton />);
    expect(trigger().getAttribute('aria-label')).toBe('Later glyph: Clock');
    await click(trigger());
    const dialog = screen.getByRole('dialog', { name: 'Later glyph' });
    expect(within(dialog).getByRole('button', { name: 'Clock' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    await click(within(dialog).getByRole('button', { name: 'Eye' }));
    expect(value()).toEqual(art('eye'));
    await click(within(dialog).getByRole('button', { name: 'Same as ghost button' }));
    expect(value()).toEqual(BUTTON);
    expect(trigger().getAttribute('aria-label')).toBe('Later glyph: Same as ghost button');
  });

  it('leaves out the ghost button’s glyph where it is not allowed', async () => {
    render(<Harness initial={art('ghost')} />);
    await click(trigger());
    expect(screen.queryByRole('button', { name: 'Same as ghost button' })).toBeNull();
  });

  it('finds a Unicode glyph by name, or takes a pasted one', async () => {
    render(<Harness initial={art('later')} />);
    await click(trigger());
    await click(screen.getByRole('tab', { name: 'Unicode' }));
    fireEvent.change(screen.getByLabelText('Search glyphs'), { target: { value: 'black star' } });
    await click(await screen.findByRole('button', { name: 'black star' }));
    expect(value()).toEqual({ kind: 'char', char: '★' });
    fireEvent.change(screen.getByLabelText('Search glyphs'), { target: { value: 'qqqzzz' } });
    expect(await screen.findByText(/No glyph matches/)).toBeTruthy();
    const use = screen.getByRole('button', { name: 'Use' }) as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText('Paste a glyph'), { target: { value: 'ab' } });
    expect(use.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Paste a glyph'), { target: { value: ' ✿ ' } });
    await click(use);
    expect(value()).toEqual({ kind: 'char', char: '✿' });
  });

  it('opens on the Unicode tab for a character', async () => {
    render(<Harness initial={{ kind: 'char', char: '★' }} />);
    await click(trigger());
    expect(screen.getByRole('tab', { name: 'Unicode' }).getAttribute('aria-selected')).toBe('true');
  });

  it('sets the glyph’s own colors, keeps them for a new glyph, and resets them', async () => {
    render(<Harness initial={art('later')} colors />);
    await click(trigger());
    fireEvent.change(screen.getByLabelText('Glyph color'), { target: { value: '#ff0000' } });
    fireEvent.change(screen.getByLabelText('Face color'), { target: { value: '#00ff00' } });
    expect(value()).toEqual({ ...art('later'), color: '#ff0000', face: '#00ff00' });
    await click(screen.getByRole('button', { name: 'Eye' }));
    expect(value()).toEqual({ ...art('eye'), color: '#ff0000', face: '#00ff00' });
    await click(screen.getByRole('button', { name: /Use the look’s colors/ }));
    expect(value()).toEqual(art('eye'));
    expect(screen.queryByRole('button', { name: /Use the look’s colors/ })).toBeNull();
  });

  it('moves between glyphs with arrow keys and closes on Escape, Done or a click outside', async () => {
    render(<Harness initial={art('ghost')} />);
    await click(trigger());
    const grid = screen.getByRole('group', { name: 'Ghostify glyphs' });
    const ghost = within(grid).getByRole('button', { name: 'Ghost' });
    ghost.focus();
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Bookmark');
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Heart');
    await act(async () => void fireEvent.keyDown(document, { key: 'Escape' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await click(trigger());
    await act(async () => void fireEvent.pointerDown(screen.getByText('Outside')));
    expect(screen.queryByRole('dialog')).toBeNull();
    await click(trigger());
    await click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
