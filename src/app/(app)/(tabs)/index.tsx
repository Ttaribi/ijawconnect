import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { fetchMembersInMetro, fetchMetros } from '@/lib/profiles';
import { colors, spacing } from '@/lib/theme';
import type { Metro, Profile } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

const openProfile = (id: string) => router.push({ pathname: '/profile/[id]', params: { id } });

export default function Home() {
  const { session, profile } = useAuth();
  const [metros, setMetros] = useState<Metro[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metroName = metros.find((m) => m.id === profile?.metro_id)?.name ?? null;
  const cityLabel = metroName ?? 'your city';

  const load = useCallback(async () => {
    if (!session || !profile?.metro_id) return;
    setError(null);
    try {
      const [m, people] = await Promise.all([fetchMetros(), fetchMembersInMetro(profile.metro_id, session.user.id)]);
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

  // Members come back newest first, so the first few are the newest arrivals.
  const newest = members.slice(0, 10);

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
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
          {newest.length > 0 ? (
            <View style={s.storiesWrap}>
              <Text style={s.storiesTitle}>New in {cityLabel}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.stories}>
                {newest.map((m) => (
                  <Pressable key={m.id} style={s.story} accessibilityRole="button" onPress={() => openProfile(m.id)}>
                    <View style={s.ring}>
                      <Avatar url={m.avatar_url} name={m.display_name} size={62} />
                    </View>
                    <Text style={s.storyName} numberOfLines={1}>
                      {m.display_name.split(' ')[0]}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <Text style={s.heading}>Ijaw people in {cityLabel}</Text>
          {error ? <Text style={s.error}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        error ? undefined : (
          <Text style={[s.muted, { paddingHorizontal: spacing.md }]}>
            No one else here yet. Invite your Ijaw friends in {cityLabel} to join.
          </Text>
        )
      }
      renderItem={({ item }) => (
        <Pressable style={s.row} accessibilityRole="button" onPress={() => openProfile(item.id)}>
          <Avatar url={item.avatar_url} name={item.display_name} size={48} />
          <View style={{ marginLeft: spacing.md, flex: 1 }}>
            <Text style={s.rowName}>{item.username}</Text>
            <Text style={s.muted} numberOfLines={1}>
              {[item.display_name, item.clan].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const s = StyleSheet.create({
  storiesWrap: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, paddingBottom: spacing.md },
  storiesTitle: { fontSize: 14, fontWeight: '600', color: colors.muted, paddingHorizontal: spacing.md, marginTop: spacing.md },
  stories: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.md },
  story: { alignItems: 'center', width: 72 },
  ring: { padding: 2, borderRadius: 999, borderWidth: 2, borderColor: colors.primary },
  storyName: { fontSize: 12, color: colors.text, marginTop: 4, maxWidth: 72 },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text, padding: spacing.md, paddingBottom: spacing.sm },
  error: { color: colors.danger, paddingHorizontal: spacing.md, marginBottom: spacing.md },
  muted: { color: colors.muted, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  rowName: { fontSize: 15, fontWeight: '600', color: colors.text },
});
