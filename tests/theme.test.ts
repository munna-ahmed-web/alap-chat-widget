/**
 * theme.ts — turns the owner's brand colour into the widget's CSS variables.
 * Covers: hover shade is darker, text on the colour stays readable (white on
 * dark brands, near-black on light ones like yellow), and a missing or
 * malformed colour falls back to the default blue instead of breaking styles.
 */
import { describe, expect, it } from 'vitest';

import { DEFAULT_COLOR, readableOn, shade, themeVars } from '../src/widget/theme';

describe('theme', () => {
  it('darkens for the hover shade', () => {
    expect(shade('#ffffff', -0.1)).toBe('#e6e6e6');
    expect(shade('#3b82f6', -0.12)).toBe('#3472d8');
  });

  it('picks white text on dark colours and dark text on light ones', () => {
    expect(readableOn('#1d4ed8')).toBe('#ffffff');
    expect(readableOn('#e11d48')).toBe('#ffffff');
    expect(readableOn('#facc15')).toBe('#111827');
    expect(readableOn('#ffffff')).toBe('#111827');
  });

  it('builds the CSS variables from the brand colour', () => {
    const vars = themeVars('#0F766E');
    expect(vars['--primary-color']).toBe('#0f766e');
    expect(vars['--primary-hover']).toBe(shade('#0f766e', -0.12));
    expect(vars['--on-primary']).toBe('#ffffff');
    expect(vars['--primary-soft']).toMatch(/^rgba\(15, 118, 110, 0\.1\d*\)$/);
  });

  it.each([undefined, null, '', 'red', '#12345'])(
    'falls back to the default for %s',
    (bad) => {
      expect(themeVars(bad)['--primary-color']).toBe(DEFAULT_COLOR);
    },
  );
});
