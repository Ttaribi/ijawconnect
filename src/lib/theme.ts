import { Appearance } from 'react-native';
import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';

// "Creek": creek blue leads, sand for warm surfaces, mangrove green in small doses
// (badges, "New", confirmations). Light is white, dark is true black, following the
// phone's setting when the app starts.
const light = {
  background: '#FFFFFF',
  surface: '#F6EFE3',
  card: '#FFFFFF',
  border: '#E6DCCB',
  text: '#0F1D28',
  muted: '#5B6670',
  primary: '#1F63B0',
  primaryText: '#FFFFFF',
  accent: '#2F7D57',
  sky: '#1F63B0',
  danger: '#B3261E',
  deep: '#0F1D28',
  wash: '#E3EEF9',
};
const dark: typeof light = {
  background: '#000000',
  surface: '#161B20',
  card: '#12171B',
  border: '#262D33',
  text: '#F4EEE4',
  muted: '#9AA3AB',
  primary: '#3E8BE0',
  primaryText: '#FFFFFF',
  accent: '#6CCB98',
  sky: '#6AAEF5',
  danger: '#FF6B5E',
  deep: '#000000',
  wash: '#0B1C30',
};

export const isDark = Appearance.getColorScheme() === 'dark';
export const colors = isDark ? dark : light;

/** Gradients: the hero wash behind event pages and featured cards. */
export const gradients = {
  sunset: [colors.primary, '#4F8FD6', '#9CC3EE'] as const,
  wash: [colors.wash, colors.background] as const,
  ember: ['#123E70', colors.primary] as const,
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
  ...(isDark ? DarkTheme : DefaultTheme),
  colors: {
    ...(isDark ? DarkTheme : DefaultTheme).colors,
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
  ['#123E70', '#1F63B0', '#7FB0E0'], // creek
  ['#0E5A5A', '#1E8C8C', '#8FD3CC'], // lagoon
  ['#1F5C3E', '#2F7D57', '#9AD1A8'], // mangrove
  ['#8A5A1C', '#C9933F', '#EED9A8'], // sandbank
  ['#9C3B1F', '#D9643A', '#F4B38A'], // sunset on the water
  ['#2C2F7A', '#4B53B8', '#A5ABEB'], // night tide
] as const;

export function pickGradient<T>(list: readonly T[], key: string): T {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
