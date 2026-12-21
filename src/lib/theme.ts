import { DarkTheme, type Theme } from 'expo-router';

// Okrika madras (Injiri) cloth on a Niger Delta night: deep indigo surfaces,
// a madder red accent and a river-sky blue, the three colours of the stripe.
export const colors = {
  background: '#121528',
  surface: '#1C2038',
  border: '#2C3150',
  text: '#EEEAF6',
  muted: '#9A98B5',
  primary: '#C93D63',
  primaryText: '#FFFFFF',
  sky: '#7FB0E0',
  danger: '#FF8A70',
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
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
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
