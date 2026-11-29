/**
 * FishScan design system.
 *
 * Palette is sampled from the app logo: deep slate navy #283840 and warm
 * amber #F8A048. Every screen uses the same type scale, radii, spacing and
 * elevation tokens so the app reads as one coherent product.
 */

export const colors = {
  /* Brand */
  brand: '#283840',
  brandDeep: '#182A33',
  brandSoft: '#405866',
  accent: '#F8A048',
  accentDeep: '#DF8128',
  accentSoft: '#FFF1E2',

  /* Surfaces */
  canvas: '#F4F7F9',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF3F7',
  border: '#E2EBF0',

  /* Type */
  ink: '#1B2F3A',
  text: '#28404D',
  muted: '#718795',
  onBrand: '#FFFFFF',
  onBrandMuted: '#B9CCD7',

  /* Status */
  success: '#1F9D6B',
  successSoft: '#E7F7EF',
  warning: '#D9872B',
  warningSoft: '#FFF4E6',
  danger: '#D9534F',
  dangerSoft: '#FDECEB',

  /* Legacy aliases — kept so every screen shares the same vocabulary */
  primary: '#283840',
  primaryDark: '#182A33',
  primaryLight: '#405866',
  background: '#F4F7F9',
  card: '#FFFFFF',
  dangerBackground: '#FDECEB',
} as const;

/** Brand gradient used by the splash loader, hero and profile headers. */
export const brandGradient = ['#314853', '#182A33'] as const;

/** Type scale: spread into a TextStyle, e.g. `style={[typography.h2]}`. */
export const typography = {
  hero: { fontSize: 34, lineHeight: 41, fontWeight: '800', letterSpacing: -0.7 },
  h1: { fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.4 },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '800' },
  h3: { fontSize: 17, lineHeight: 23, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 19 },
  caption: { fontSize: 12, lineHeight: 17 },
  overline: { fontSize: 11, lineHeight: 15, fontWeight: '800', letterSpacing: 1.3 },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 22,
  xl: 28,
  full: 999,
} as const;

/** Soft, layered elevation — subtler than a heavy border on every card. */
export const shadow = {
  sm: {
    shadowColor: '#16303D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#16303D',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 4,
  },
  lg: {
    shadowColor: '#16303D',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;
