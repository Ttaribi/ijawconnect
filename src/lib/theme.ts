import { DefaultTheme, type Theme } from 'expo-router';

// Light theme: warm sand, deep mocha text, and terracotta as the main color for
// buttons and highlights. Gradients and per-person avatar colors add the energy.
export const colors = {
  background: '#F6EDE4',
  surface: '#EBDDCF',
  border: '#DCC8B5',
  text: '#2A2416',
  muted: '#6E6552',
  primary: '#B5531F',
  primaryText: '#FFFFFF',
  // Brighter terracotta for decoration (rings, stripe); darker where it's text.
  accent: '#E07A3F',
  sky: '#A3461A',
  danger: '#B3261E',
  /** Deep mocha for dark cards and overlays. */
  deep: '#2A2416',
};

/** Gradients: the hero wash behind event pages and featured cards. */
export const gradients = {
  sunset: ['#B5531F', '#E07A3F', '#F2B07A'] as const,
  wash: ['#F2C9A8', '#F6EDE4'] as const,
  ember: ['#7A2E12', '#B5531F'] as const,
};

/** Two-stop gradients for people without a photo, picked by name so each person keeps theirs. */
export const avatarGradients = [
  ['#B5531F', '#F2A65A'],
  ['#C2417F', '#F28DB2'],
  ['#2F5FC4', '#7FB0E0'],
  ['#7E3A8A', '#C47BD1'],
  ['#C98A0B', '#F2C94C'],
  ['#5B4A2E', '#A68B5B'],
] as const;

/** Figtree, loaded in the root layout. One family for everything. */
export const fonts = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  extrabold: 'Figtree_800ExtraBold',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

/** Navigation theme so headers, tab bar and screen backgrounds match. */
export const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
    notification: colors.primary,
  },
  fonts: {
    regular: { fontFamily: fonts.regular, fontWeight: 'normal' },
    medium: { fontFamily: fonts.medium, fontWeight: 'normal' },
    bold: { fontFamily: fonts.bold, fontWeight: 'normal' },
    heavy: { fontFamily: fonts.extrabold, fontWeight: 'normal' },
  },
};

/** Poster colors for events without a cover. Each event keeps the same one. */
export const posterGradients = [
  ['#B5531F', '#E07A3F', '#F2B07A'],
  ['#9E2F5E', '#D65A8C', '#F2A0B8'],
  ['#1F4FA8', '#4C86D6', '#9CC3EE'],
  ['#5E2A78', '#9B5BB8', '#D3A5E3'],
  ['#A86A06', '#DDA21F', '#F4D27A'],
  ['#7A2E12', '#C2502A', '#F08A5D'],
] as const;

export function pickGradient<T>(list: readonly T[], key: string): T {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
