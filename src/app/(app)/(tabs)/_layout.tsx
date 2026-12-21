import { FontAwesome6 } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { colors } from '@/lib/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShadowVisible: false,
        headerTitleAlign: 'center',
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'IjawConnect',
          headerTitleStyle: { fontWeight: '700', color: colors.primary },
          tabBarAccessibilityLabel: 'Home',
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="house" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="events"
        options={{
          title: 'Events',
          headerTitleStyle: { fontWeight: '700', color: colors.text },
          tabBarAccessibilityLabel: 'Events',
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="calendar" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          headerTitleStyle: { fontWeight: '700', color: colors.text },
          tabBarAccessibilityLabel: 'Messages',
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="paper-plane" size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          tabBarAccessibilityLabel: 'Your profile',
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="user" size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
