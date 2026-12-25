import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView } from 'react-native';

import { Text } from '@/components/Text';

import { ActionButton, ProfileView } from '@/components/ProfileView';
import { columns, useWide } from '@/lib/layout';
import { getOrCreateDm } from '@/lib/messages';
import { fetchMetros, fetchProfile } from '@/lib/profiles';
import { colors, spacing } from '@/lib/theme';
import type { ProfileWithLinks } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

export default function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const isMe = session?.user.id === id;
  const wide = useWide();

  async function message() {
    try {
      const conversationId = await getOrCreateDm(id);
      router.push({ pathname: '/chat/[id]', params: { id: conversationId } });
    } catch (e: any) {
      Alert.alert('Could not open chat', e.message ?? String(e));
    }
  }
  const [profile, setProfile] = useState<ProfileWithLinks | null>(null);
  const [metroName, setMetroName] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [p, metros] = await Promise.all([fetchProfile(id), fetchMetros()]);
        if (!active) return;
        setProfile(p);
        setMetroName(metros.find((m) => m.id === p?.metro_id)?.name ?? null);
        setState(p ? 'ready' : 'missing');
      } catch {
        if (active) setState('error');
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        { padding: spacing.md },
        wide && { width: '100%', maxWidth: columns.profile, alignSelf: 'center', paddingTop: spacing.xl },
      ]}
    >
      <Stack.Screen options={{ title: profile ? `@${profile.username}` : '' }} />
      {state === 'loading' && <ActivityIndicator color={colors.primary} />}
      {state === 'missing' && <Text style={{ color: colors.muted }}>This profile isn't available.</Text>}
      {state === 'error' && <Text style={{ color: colors.danger }}>Couldn't load this profile. Try again.</Text>}
      {state === 'ready' && profile && (
        <ProfileView
          profile={profile}
          metroName={metroName}
          wide={wide}
          actions={isMe ? undefined : <ActionButton title="Message" primary onPress={message} />}
        />
      )}
    </ScrollView>
  );
}
