import { act, cleanup, render } from '@testing-library/react';
import { DEFAULT_BUTTON_STYLE } from '@/src/store/button-style';
import { art, BUTTON, char, EMOJI_GHOST, GHOST_GLYPH } from '@/src/store/glyph';
import { DEFAULT_SETTINGS, saveSettings } from '@/src/store/settings';
import { Glyph } from '@/src/ui/Glyph';

afterEach(cleanup);

const withLook = (glyph: typeof DEFAULT_BUTTON_STYLE.glyph) =>
  saveSettings({
    ...DEFAULT_SETTINGS,
    ui: { ...DEFAULT_SETTINGS.ui, buttonStyle: { ...DEFAULT_BUTTON_STYLE, glyph } },
  });

describe('Glyph', () => {
  it('draws a drawn glyph at the given size, colored by CSS unless it has colors', () => {
    const { container } = render(
      <>
        <Glyph glyph={art('eye')} className="size-4" />
        <Glyph glyph={{ ...art('eye'), color: '#ff0000' }} />
      </>,
    );
    const [plain, own] = [...container.querySelectorAll('.glyph')] as HTMLElement[];
    expect(plain?.classList.contains('size-4')).toBe(true);
    expect(plain?.getAttribute('aria-hidden')).toBe('true');
    expect(plain?.querySelector('.g-body')).toBeTruthy();
    expect(own?.querySelector('svg')?.style.getPropertyValue('--gb-icon')).toBe('#ff0000');
  });

  it('keeps the ghost as the sticker, and draws a character as text', () => {
    const { container } = render(
      <>
        <Glyph glyph={GHOST_GLYPH} className="size-4" />
        <Glyph glyph={char('★')} />
      </>,
    );
    expect(container.querySelector('img.size-4')).toBeTruthy();
    expect(container.querySelector('.glyph text')?.textContent).toBe('★');
  });

  it('shows the ghost button’s glyph for `button`, and follows it', async () => {
    await withLook(art('star'));
    const { container } = render(<Glyph glyph={BUTTON} />);
    await vi.waitFor(() => expect(container.querySelector('.glyph .g-body path')).toBeTruthy());
    expect(container.querySelector('img')).toBeNull();
    await act(() => withLook(EMOJI_GHOST));
    await vi.waitFor(() => expect(container.querySelector('.glyph text')?.textContent).toBe('👻'));
  });
});
