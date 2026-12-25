import { StyleSheet, View, type ViewStyle } from 'react-native';

import { colors } from '@/lib/theme';

// One repeat of a madras check, read as a single row of bands.
const BANDS: { color: string; flex: number }[] = [
  { color: colors.primary, flex: 6 },
  { color: colors.background, flex: 1 },
  { color: colors.accent, flex: 2 },
  { color: colors.background, flex: 1 },
  { color: colors.primary, flex: 2 },
  { color: colors.text, flex: 1 },
  { color: colors.primary, flex: 2 },
  { color: colors.background, flex: 1 },
  { color: colors.accent, flex: 4 },
  { color: colors.muted, flex: 3 },
];

/** A thin madras band. The app's one decorative mark, used sparingly. */
export function Stripe({ height = 4, repeats = 3, style }: { height?: number; repeats?: number; style?: ViewStyle }) {
  return (
    <View
      style={[s.row, { height }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: repeats }).flatMap((_, r) =>
        BANDS.map((b, i) => <View key={`${r}-${i}`} style={{ flex: b.flex, backgroundColor: b.color }} />),
      )}
    </View>
  );
}

const s = StyleSheet.create({ row: { flexDirection: 'row', overflow: 'hidden', borderRadius: 2 } });
