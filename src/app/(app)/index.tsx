import { Link, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button } from '@/components/ui';
import { fetchMembersInMetro, fetchMetros } from '@/lib/profiles';
import { colors, spacing } from '@/lib/theme';
import type { Metro, Profile } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

export default function Home() {
  const { session, profile, signOut } = useAuth();
  const [metros, setMetros] = useState<Metro[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metroName = metros.find((m) => m.id === profile?.metro_id)?.name ?? null;

  const load = useCallback(async () => {
    if (!session || !profile?.metro_id) return;
    setError(null);
    try {
      const [m, people] = await Promise.all([
        fetchMetros(),
        fetchMembersInMetro(profile.metro_id, session.user.id),
      ]);
      setMetros(m);
      setMembers(people);
    } catch (e: any) {
      setError(e.message ?? String(e));
    }
  }, [session, profile?.metro_id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!session || !profile) return null;

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg }}
      data={members}
      keyExtractor={(p) => p.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
      ListHeaderComponent={
        <View>
          <Pressable
            style={s.me}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/profile/[id]', params: { id: profile.id } })}
          >
            <Avatar url={profile.avatar_url} name={profile.display_name} size={56} />
            <View style={{ marginLeft: spacing.md, flex: 1 }}>
              <Text style={s.meName}>{profile.display_name}</Text>
              <Text style={s.muted}>View your profile</Text>
            </View>
          </Pressable>
          <Link href="/edit-profile" style={s.editLink}>
            Edit profile
          </Link>

          <Text style={s.heading}>Ijaw people in {metroName ?? 'your city'}</Text>
          {error ? <Text style={{ color: colors.danger, marginBottom: spacing.md }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        error ? undefined : (
          <Text style={s.muted}>
            No one else here yet. Invite your Ijaw friends in {metroName ?? 'your city'} to join.
          </Text>
        )
      }
      renderItem={({ item }) => (
        <Pressable
          style={s.row}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/profile/[id]', params: { id: item.id } })}
        >
          <Avatar url={item.avatar_url} name={item.display_name} size={44} />
          <View style={{ marginLeft: spacing.md, flex: 1 }}>
            <Text style={s.rowName}>{item.display_name}</Text>
            <Text style={s.muted} numberOfLines={1}>
              {[item.clan, item.family_state].filter(Boolean).join(' · ') || 'Ijaw'}
            </Text>
          </View>
        </Pressable>
      )}
      ListFooterComponent={
        <View style={{ marginTop: spacing.xl }}>
          <Button variant="secondary" title="Sign out" onPress={signOut} />
        </View>
      }
    />
  );
}

const s = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.surface, borderRadius: 12 },
  meName: { fontSize: 18, fontWeight: '700', color: colors.text },
  editLink: { color: colors.primary, fontWeight: '600', marginTop: spacing.sm, marginBottom: spacing.lg },
  heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  muted: { color: colors.muted, fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowName: { fontSize: 16, fontWeight: '600', color: colors.text },
});
