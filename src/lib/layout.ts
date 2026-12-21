import { Platform, useWindowDimensions } from 'react-native';

/** Width where the web version switches to the desktop layout (side menu, centered columns). */
export const WIDE_BREAKPOINT = 768;

/** True on web when the window is wide enough for the desktop layout. */
export function useWide() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_BREAKPOINT;
}

/** Centered column widths, matching Instagram on desktop. */
export const columns = { profile: 935, feed: 630 };

/** Style for a centered column on the desktop layout. */
export const centered = (maxWidth: number) => ({ width: '100%' as const, maxWidth, alignSelf: 'center' as const });
