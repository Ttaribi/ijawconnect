import { FontAwesome6 } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView } from 'react-native';

import { Text } from '@/components/Text';
import { ActionButton, ProfileView } from '@/components/ProfileView';
import { columns, useWide } from '@/lib/layout';
import { fetchMetros } from '@/lib/profiles';
import { colors, fonts, spacing } from '@/lib/theme';
import { useAuth } from '@/providers/AuthProvider';

export default function MyProfile() {
  const { profile, signOut } = useAuth();
  const [metroName, setMetroName] = useState<string | null>(null);
  const wide = useWide();

  useEffect(() => {
    fetchMetros()
      .then((m) => setMetroName(m.find((x) => x.id === profile?.metro_id)?.name ?? null))
      .catch(() => setMetroName(null));
  }, [profile?.metro_id]);

  if (!profile) return null;

  // Alert has no menu on web, so the web header gets a plain sign-out button instead.
  const openMenu = () =>
    Alert.alert('Account', undefined, [
      { text: 'Edit profile', onPress: () => router.push('/edit-profile') },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        { padding: spacing.md },
        wide && { width: '100%', maxWidth: columns.profile, alignSelf: 'center', paddingTop: spacing.xl },
      ]}
    >
      <Stack.Screen
        options={{
          title: `@${profile.username}`,
          headerShown: !wide,
          headerTitleStyle: { fontFamily: fonts.bold, fontSize: 19, color: colors.text },
          headerRight: () =>
            Platform.OS === 'web' ? (
              <Pressable onPress={signOut} accessibilityRole="button" style={{ paddingHorizontal: spacing.md }}>
                <Text style={{ color: colors.text, fontFamily: fonts.semibold }}>Sign out</Text>
              </Pressable>
            ) : (
            <Pressable onPress={openMenu} accessibilityRole="button" accessibilityLabel="Menu" style={{ paddingHorizontal: spacing.md }}>
              <FontAwesome6 name="bars" size={20} color={colors.text} />
            </Pressable>
            ),
        }}
      />
      <ProfileView
        profile={profile}
        metroName={metroName}
        wide={wide}
        actions={
          <>
            <ActionButton title="Edit profile" onPress={() => router.push('/edit-profile')} />
            <ActionButton title="Find people" primary onPress={() => router.navigate('/')} />
            {wide ? <ActionButton title="Sign out" onPress={signOut} /> : null}
          </>
        }
      />
    </ScrollView>
  );
}
