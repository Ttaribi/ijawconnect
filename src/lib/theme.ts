import { DarkTheme, type Theme } from 'expo-router';

// Dark theme: deep green-black, like the Niger Delta at night, with an emerald accent.
export const colors = {
  background: '#0D1412',
  surface: '#17211E',
  border: '#27342F',
  text: '#ECF2EF',
  muted: '#8EA199',
  primary: '#3DD598',
  primaryText: '#05201A',
  danger: '#FF6B5E',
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
};
