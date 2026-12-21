import { FontAwesome6 } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { useWindowDimensions, View } from 'react-native';

import { SideNav } from '@/components/SideNav';
import { Stripe } from '@/components/Stripe';
import { Text } from '@/components/Text';

import { columns, useWide } from '@/lib/layout';
import { colors, fonts } from '@/lib/theme';

/** Left-aligned wordmark with the madras band under it, Instagram style. */
function Wordmark() {
  return (
    <View accessibilityRole="header">
      <Text style={{ fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -0.8, color: colors.text }}>IjawConnect</Text>
      <Stripe height={3} repeats={1} style={{ width: 64, marginTop: 2 }} />
    </View>
  );
}

export default function TabsLayout() {
  // On a wide web window the tabs become a side menu and the wordmark moves into it.
  const wide = useWide();
  const { width } = useWindowDimensions();
  // Line header buttons up with the right edge of the centered column, not the window.
  const contentWidth = width - (width >= 1100 ? 245 : 76);
  const rightInset = wide ? Math.max(0, (contentWidth - columns.feed) / 2) : 0;
  return (
    <Tabs
      tabBar={wide ? (props) => <SideNav {...props} /> : undefined}
      screenOptions={{
        tabBarPosition: wide ? 'left' : 'bottom',
        headerRightContainerStyle: { paddingRight: rightInset },
        headerLeftContainerStyle: { paddingLeft: rightInset },
        headerTitleAlign: 'center',
        headerShadowVisible: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'IjawConnect',
          headerShown: !wide,
          headerTitleAlign: 'left',
          headerTitle: () => <Wordmark />,
          tabBarAccessibilityLabel: 'Home',
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="house" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="events"
        options={{
          title: 'Events',
          headerTitleStyle: { fontFamily: fonts.bold, fontSize: 19, color: colors.text },
          tabBarAccessibilityLabel: 'Events',
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="calendar" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          headerTitleStyle: { fontFamily: fonts.bold, fontSize: 19, color: colors.text },
          tabBarAccessibilityLabel: 'Messages',
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="paper-plane" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: 'Profile',
          tabBarAccessibilityLabel: 'Your profile',
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="user" size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
