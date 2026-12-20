import { Stack } from 'expo-router';

import { colors } from '@/lib/theme';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: colors.primary }}>
      <Stack.Screen name="index" options={{ title: 'IjawConnect' }} />
      <Stack.Screen name="profile/[id]" options={{ title: 'Profile' }} />
      <Stack.Screen name="edit-profile" options={{ title: 'Edit profile' }} />
    </Stack>
  );
}
