/** The widget's colours, derived from one brand colour the owner picks. */

export const DEFAULT_COLOR = '#3b82f6';

const HEX = /^#[0-9a-f]{6}$/i;

const toRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const toHex = (rgb: number[]) =>
  `#${rgb
    .map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0'))
    .join('')}`;

/** Lighten (amount > 0) or darken (amount < 0) by a fraction of the way to white/black. */
export const shade = (hex: string, amount: number): string =>
  toHex(
    toRgb(hex).map((c) => (amount < 0 ? c * (1 + amount) : c + (255 - c) * amount)),
  );

const luminance = (hex: string) => {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Text colour for content drawn on `hex` — whichever contrasts more. A
 * yellow or pastel brand would make white button icons unreadable. */
export const readableOn = (hex: string): string => {
  const l = luminance(hex);
  const onWhite = 1.05 / (l + 0.05);
  const onDark = (l + 0.05) / (luminance('#111827') + 0.05);
  return onWhite >= onDark ? '#ffffff' : '#111827';
};

export const themeVars = (color?: string | null): Record<string, string> => {
  const primary = color && HEX.test(color) ? color.toLowerCase() : DEFAULT_COLOR;
  const [r, g, b] = toRgb(primary);
  return {
    '--primary-color': primary,
    '--primary-hover': shade(primary, -0.12),
    '--on-primary': readableOn(primary),
    '--primary-soft': `rgba(${r}, ${g}, ${b}, 0.1)`,
  };
};
