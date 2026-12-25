import { DarkTheme, type Theme } from 'expo-router';

// Dark theme: deep river blue-black with a bright blue accent, a nod to Ijaw river country.
export const colors = {
  background: '#0B0F17',
  surface: '#151B26',
  border: '#252D3B',
  text: '#EEF1F6',
  muted: '#8B95A7',
  primary: '#4D8EFF',
  primaryText: '#FFFFFF',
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
