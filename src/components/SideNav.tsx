import { FontAwesome6 } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Stripe } from '@/components/Stripe';
import { Text } from '@/components/Text';
import { colors, fonts, spacing } from '@/lib/theme';

const ITEMS: Record<string, { icon: string; label: string }> = {
  index: { icon: 'house', label: 'Home' },
  events: { icon: 'calendar', label: 'Events' },
  messages: { icon: 'paper-plane', label: 'Messages' },
  me: { icon: 'user', label: 'Profile' },
};

/**
 * Desktop web navigation: a fixed menu down the left side, like Instagram on a
 * laptop. Shows labels when there's room and icons only on narrower windows.
 */
export function SideNav({ state, navigateToTab }: BottomTabBarProps) {
  const { width } = useWindowDimensions();
  const labels = width >= 1100;

  return (
    <View style={[s.bar, { width: labels ? 245 : 76 }]}>
      <View style={[s.brand, !labels && { alignItems: 'center' }]}>
        {labels ? (
          <>
            <Text style={s.wordmark}>IjawConnect</Text>
            <Stripe height={3} repeats={1} style={{ width: 64, marginTop: 2 }} />
          </>
        ) : (
          <Text style={s.mark}>IC</Text>
        )}
      </View>

      {state.routes.map((route, index) => {
        const item = ITEMS[route.name];
        if (!item) return null;
        const focused = state.index === index;
        const onPress = () => {
          if (!focused) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="link"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
              s.item,
              !labels && { justifyContent: 'center' },
              (hovered || pressed) && { backgroundColor: colors.surface },
            ]}
          >
            <View style={s.icon}>
              <FontAwesome6 name={item.icon} size={22} solid={focused} color={focused ? colors.text : colors.muted} />
            </View>
            {labels ? <Text style={[s.label, focused && s.labelOn]}>{item.label}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.lg,
  },
  brand: { paddingHorizontal: spacing.sm, marginBottom: spacing.xl, minHeight: 40 },
  wordmark: { fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -0.8, color: colors.text },
  mark: { fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: -0.8, color: colors.text },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: spacing.xs,
  },
  icon: { width: 26, alignItems: 'center' },
  label: { fontSize: 16, color: colors.text },
  labelOn: { fontFamily: fonts.bold },
});
