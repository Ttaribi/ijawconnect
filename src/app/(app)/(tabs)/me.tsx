import { FontAwesome6 } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView } from 'react-native';

import { ActionButton, ProfileView } from '@/components/ProfileView';
import { fetchMetros } from '@/lib/profiles';
import { colors, fonts, spacing } from '@/lib/theme';
import { useAuth } from '@/providers/AuthProvider';

export default function MyProfile() {
  const { profile, signOut } = useAuth();
  const [metroName, setMetroName] = useState<string | null>(null);

  useEffect(() => {
    fetchMetros()
      .then((m) => setMetroName(m.find((x) => x.id === profile?.metro_id)?.name ?? null))
      .catch(() => setMetroName(null));
  }, [profile?.metro_id]);

  if (!profile) return null;

  const openMenu = () =>
    Alert.alert('Account', undefined, [
      { text: 'Edit profile', onPress: () => router.push('/edit-profile') },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.md }}>
      <Stack.Screen
        options={{
          title: `@${profile.username}`,
          headerShown: true,
          headerTitleStyle: { fontFamily: fonts.bold, fontSize: 19, color: colors.text },
          headerRight: () => (
            <Pressable onPress={openMenu} accessibilityRole="button" accessibilityLabel="Menu" style={{ paddingHorizontal: spacing.md }}>
              <FontAwesome6 name="bars" size={20} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <ProfileView
        profile={profile}
        metroName={metroName}
        actions={
          <>
            <ActionButton title="Edit profile" onPress={() => router.push('/edit-profile')} />
            <ActionButton title="Find people" primary onPress={() => router.navigate('/')} />
          </>
        }
      />
    </ScrollView>
  );
}
