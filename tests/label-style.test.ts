import { labelBelow, labelRoom, labelVars } from '@/src/look/button-look';
import { DEFAULT_LABEL_STYLE, migrateLabel, normalizeLabel } from '@/src/store/label-style';
import { DEFAULT_SETTINGS, labelFor, withDefaults } from '@/src/store/settings';

describe('label style', () => {
  it('clamps and falls back to the default', () => {
    expect(
      normalizeLabel({
        show: false,
        color: 'red',
        background: '#000000',
        size: 99,
        weight: 650,
        radius: -3,
        outline: '#FFFFFF',
        outlineWidth: 9,
        shadow: 'huge',
        blur: 'yes',
      }),
    ).toEqual({
      ...DEFAULT_LABEL_STYLE,
      show: false,
      background: '#000000',
      size: 16,
      weight: 700,
      radius: 0,
      outline: '#ffffff',
      outlineWidth: 4,
    });
    expect(normalizeLabel(undefined)).toEqual(DEFAULT_LABEL_STYLE);
  });

  it('migrates the label set in Actions before v4.2', () => {
    // Never changed: the new default.
    const old = {
      show: true,
      color: '#ffffff',
      background: '#1e1b4bdd',
      size: 11,
      weight: 600,
      radius: 6,
    };
    expect(migrateLabel(undefined, old)).toEqual(DEFAULT_LABEL_STYLE);
    // Changed: kept, with the new fields at their defaults.
    expect(migrateLabel(undefined, { ...old, background: '#000000', size: 13 })).toEqual({
      ...DEFAULT_LABEL_STYLE,
      background: '#000000',
      size: 13,
    });
    // A saved ui.labelStyle wins.
    expect(migrateLabel({ shadow: 'strong' }, { ...old, size: 13 }).shadow).toBe('strong');
    const s = withDefaults({ actions: { label: { ...old, show: false } } } as never);
    expect(s.ui.labelStyle.show).toBe(false);
  });

  it('uses a site’s own label style, else the global one', () => {
    const own = { ...DEFAULT_LABEL_STYLE, background: '#000000' };
    const s = {
      ...DEFAULT_SETTINGS,
      ui: { ...DEFAULT_SETTINGS.ui, siteLabelStyles: { devto: own } },
    };
    expect(labelFor(s, 'devto')).toBe(own);
    expect(labelFor(s, 'other')).toBe(s.ui.labelStyle);
    expect(labelFor(s)).toBe(s.ui.labelStyle);
  });

  it('places the label on its side, flipping at the window edge when allowed', () => {
    const above = DEFAULT_LABEL_STYLE;
    const below = { ...DEFAULT_LABEL_STYLE, position: 'below' as const };
    // Plenty of room: each stays on its side.
    expect(labelBelow(above, 300, 36, 800)).toBe(false);
    expect(labelBelow(below, 300, 36, 800)).toBe(true);
    // At the top edge above flips below; at the bottom edge below flips above.
    expect(labelBelow(above, 10, 36, 800)).toBe(true);
    expect(labelBelow(below, 750, 36, 800)).toBe(false);
    // Flip off: they stay where they are set.
    expect(labelBelow({ ...above, flip: false }, 10, 36, 800)).toBe(false);
    expect(labelBelow({ ...below, flip: false }, 750, 36, 800)).toBe(true);
    // A bigger distance needs more room.
    expect(labelBelow({ ...above, gap: 0 }, 32, 36, 800)).toBe(false);
    expect(labelBelow({ ...above, gap: 16 }, 32, 36, 800)).toBe(true);
  });

  it('clamps the position, distance and flip', () => {
    expect(normalizeLabel({ position: 'left', gap: 40, flip: 'no' })).toMatchObject({
      position: 'above',
      gap: 16,
      flip: true,
    });
    expect(normalizeLabel({ position: 'below', gap: -2, flip: false })).toMatchObject({
      position: 'below',
      gap: 0,
      flip: false,
    });
  });

  it('writes the outline, shadow and backdrop into CSS properties', () => {
    const v = labelVars({ ...DEFAULT_LABEL_STYLE, shadow: 'none', blur: true, outlineWidth: 2 });
    expect(v['--lb-outline-w']).toBe('2px');
    expect(v['--lb-shadow']).toBe('0 0 #0000');
    expect(v['--lb-blur']).toContain('blur(');
    expect(labelRoom({ ...DEFAULT_LABEL_STYLE, outlineWidth: 4 })).toBeGreaterThan(
      labelRoom({ ...DEFAULT_LABEL_STYLE, outlineWidth: 0 }),
    );
  });
});
