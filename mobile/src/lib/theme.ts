// Stackd design tokens — the single source of truth for the visual identity:
// black background, white text, green reserved for positive reinforcement.
// Mirrors the web app's @theme block (src/index.css) so both stay in sync.

export const colors = {
  ink: '#000000', // app background
  surface: '#0E0F13', // base card
  surface2: '#16181F', // elevated card (hero, sheets)
  surface3: '#1D212B', // inputs, chips
  hairline: '#262A33', // borders / dividers

  accent: '#22C55E', // positive / primary action
  accentStrong: '#16A34A',
  accentSoft: '#0F2417', // tinted fills
  accentFaint: '#0A1A11',

  lilac: '#C4B5FD', // light-purple highlight (meal-plan balances)

  warn: '#F59E0B', // approaching a limit
  danger: '#EF4444', // over a limit / destructive

  white: '#FFFFFF', // primary text
  muted: '#A1A1AA', // secondary text
  faint: '#6B7280', // tertiary text
} as const;

/** Append an alpha component to a #RRGGBB hex color. */
export function withAlpha(hex: string, opacity: number): string {
  const a = Math.round(Math.min(1, Math.max(0, opacity)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}

/** Border radii — mirrors the web's rounded-xl / 2xl / 3xl scale. */
export const radii = {
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

/** Horizontal screen padding (the web's px-5). */
export const screenX = 20;

/** Inter weights registered in app/_layout.tsx. */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

export type FontWeight = keyof typeof fonts;
