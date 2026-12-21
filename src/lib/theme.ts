import { DefaultTheme, type Theme } from 'expo-router';

// Light theme: soft sand background, mocha for text and buttons, watermelon pink
// for the accents (story rings, the stripe, clan tags).
export const colors = {
  background: '#F0E5DB',
  surface: '#E4D5C6',
  border: '#D2BFAE',
  text: '#2E2B1A',
  muted: '#6B6650',
  primary: '#474329',
  primaryText: '#FFFFFF',
  // Watermelon pink for decoration, darkened a touch where it's used as text so it stays readable.
  accent: '#FC75B4',
  sky: '#D9468C',
  danger: '#B3261E',
};

/** Bricolage Grotesque, loaded in the root layout. One family for everything. */
export const fonts = {
  regular: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
  extrabold: 'BricolageGrotesque_800ExtraBold',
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
