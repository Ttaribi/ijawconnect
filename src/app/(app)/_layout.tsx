import { Stack } from 'expo-router';

import { colors, fonts } from '@/lib/theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.text,
        headerShadowVisible: false,
        // iOS 26 makes headers see-through by default, which let profiles and events scroll under them.
        headerTransparent: false,
        headerStyle: { backgroundColor: colors.background },
        // Chevron only, like Instagram. Otherwise iOS labels it with the route group name "(tabs)".
        headerBackButtonDisplayMode: 'minimal',
        headerBackTitle: 'Back',
        headerTitleStyle: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="profile/[id]" options={{ title: '' }} />
      <Stack.Screen name="edit-profile" options={{ title: 'Edit profile' }} />
      <Stack.Screen name="chat/[id]" options={{ title: '' }} />
      <Stack.Screen name="new-message" options={{ title: 'New message', presentation: 'modal' }} />
      <Stack.Screen name="new-community" options={{ title: 'New community', presentation: 'modal' }} />
      <Stack.Screen name="event/[id]" options={{ title: '' }} />
      <Stack.Screen name="new-event" options={{ title: 'New event', presentation: 'modal' }} />
      <Stack.Screen name="edit-event/[id]" options={{ title: 'Edit event', presentation: 'modal' }} />
    </Stack>
  );
}
