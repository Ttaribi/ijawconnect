import { FontAwesome6 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';

import { EventCard } from '@/components/EventCard';
import { Text } from '@/components/Text';
import { Avatar } from '@/components/ui';
import { fetchUpcomingEvents } from '@/lib/events';
import { plural } from '@/lib/format';
import { centered, columns, useWide } from '@/lib/layout';
import { fetchCityChannel } from '@/lib/messages';
import { fetchMembersInMetro, fetchMetros } from '@/lib/profiles';
import { colors, gradients, spacing } from '@/lib/theme';
import type { Conversation, EventItem, Metro, Profile } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

const openProfile = (id: string) => router.push({ pathname: '/profile/[id]', params: { id } });

/** Members who joined in the last two weeks count as new. */
const NEW_WINDOW_MS = 14 * 24 * 3600 * 1000;

export default function Home() {
  const { session, profile } = useAuth();
  const wide = useWide();
  const [metros, setMetros] = useState<Metro[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [nextEvent, setNextEvent] = useState<EventItem | null>(null);
  const [channel, setChannel] = useState<Conversation | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [clanFilter, setClanFilter] = useState<string | null>(null);

  const metro = metros.find((m) => m.id === profile?.metro_id) ?? null;
  // "Other" isn't a place, so headings fall back to plain wording there.
  const isPlace = metro !== null && metro.id !== 'other';
  const cityName = isPlace ? metro.name : null;
  const shortCity = cityName?.split(' & ')[0] ?? null;

  const load = useCallback(async () => {
    if (!session || !profile?.metro_id) return;
    setError(false);
    try {
      const [m, people, events, cityChannel] = await Promise.all([
        fetchMetros(),
        fetchMembersInMetro(profile.metro_id, session.user.id),
        fetchUpcomingEvents(),
        fetchCityChannel(profile.metro_id, session.user.id),
      ]);
      setMetros(m);
      setMembers(people);
      setNextEvent(events.find((e) => e.metro_id === profile.metro_id) ?? null);
      setChannel(cityChannel);
    } catch {
      setError(true);
    } finally {
      setLoaded(true);
    }
  }, [session, profile?.metro_id]);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(
    () => (clanFilter ? members.filter((m) => m.clan === clanFilter) : members),
    [members, clanFilter],
  );

  if (!session || !profile) return null;

  if (!loaded) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  // Only genuinely new people, and only when they aren't simply everyone in the list below.
  const now = Date.now();
  const newcomers = members.filter((m) => m.created_at && now - new Date(m.created_at).getTime() < NEW_WINDOW_MS);
  const showNewcomers = newcomers.length > 0 && newcomers.length < members.length;

  const invite = async () => {
    const where = cityName ? ` in ${cityName}` : '';
    try {
      await Share.share({ message: `I'm on IjawConnect, an app for Ijaw people${where}. Join me there!` });
    } catch {
      // Sharing isn't available everywhere (some desktop browsers). Nothing to recover.
    }
  };

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
        wide && [centered(columns.feed), { paddingTop: spacing.lg }],
      ]}
      data={error ? [] : shown}
      keyExtractor={(p) => p.id}
      refreshControl={
        <RefreshControl
          tintColor={colors.muted}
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
          {error ? (
            <View style={s.errorBox}>
              <Text style={s.errorText}>Couldn't load your city. Check your connection and try again.</Text>
              <Pressable accessibilityRole="button" onPress={load} style={s.retry}>
                <Text style={s.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : null}

          {!error && (nextEvent || channel) ? (
            <View style={s.happening}>
              <Text style={s.sectionTitle}>{shortCity ? `Happening in ${shortCity}` : 'Happening near you'}</Text>
              {nextEvent ? (
                <>
                  <View style={s.eventWrap}>
                    <EventCard event={nextEvent} cityName={null} />
                  </View>
                  <Pressable accessibilityRole="link" onPress={() => router.navigate('/events')} style={s.seeAll}>
                    <Text style={s.seeAllText}>See all events</Text>
                  </Pressable>
                </>
              ) : null}
              {channel ? (
                <Pressable
                  style={({ pressed }) => [s.channel, pressed && { opacity: 0.85 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Open the ${channel.name} city chat, ${plural(channel.member_count, 'member')}`}
                  onPress={() => router.push({ pathname: '/chat/[id]', params: { id: channel.id } })}
                >
                  <LinearGradient
                    colors={gradients.ember}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={s.channelIcon}
                  >
                    <FontAwesome6 name="hashtag" size={18} color={colors.primaryText} />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={s.channelName}>{channel.name} city chat</Text>
                    <Text style={s.muted}>
                      {channel.joined
                        ? plural(channel.member_count, 'member')
                        : `Join ${plural(channel.member_count, 'member')}`}
                    </Text>
                  </View>
                  <FontAwesome6 name="chevron-right" size={14} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {!error && showNewcomers ? (
            <View style={s.newWrap}>
              <Text style={[s.sectionTitle, { paddingHorizontal: spacing.md }]}>Just joined</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.newRow}>
                {newcomers.slice(0, 10).map((m) => (
                  <Pressable
                    key={m.id}
                    style={s.newPerson}
                    accessibilityRole="button"
                    accessibilityLabel={`${m.display_name}, joined recently. Open profile`}
                    onPress={() => openProfile(m.id)}
                  >
                    <Avatar url={m.avatar_url} name={m.display_name} size={58} />
                    <Text style={s.newBadge}>New</Text>
                    <Text style={s.newName} numberOfLines={1}>
                      {m.display_name.split(' ')[0]}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {!error ? (
            <>
              <Text style={s.heading}>{shortCity ? `Ijaw people in ${shortCity}` : 'Ijaw people near you'}</Text>
              {clanFilter ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Showing ${clanFilter} only. Show everyone`}
                  onPress={() => setClanFilter(null)}
                  style={s.filter}
                >
                  <Text style={s.filterText}>{clanFilter} only</Text>
                  <FontAwesome6 name="xmark" size={12} color={colors.primaryText} />
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        error ? undefined : (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>
              {clanFilter
                ? `No one from ${clanFilter} here yet`
                : `You're one of the first${shortCity ? ` in ${shortCity}` : ''}`}
            </Text>
            <Text style={s.muted}>Invite your Ijaw friends so you have people to meet, message and plan with.</Text>
            <Pressable accessibilityRole="button" onPress={invite} style={s.inviteButton}>
              <FontAwesome6 name="share-from-square" size={15} color={colors.primaryText} />
              <Text style={s.inviteText}>Invite friends</Text>
            </Pressable>
          </View>
        )
      }
      renderItem={({ item }) => {
        const sameClan = !!item.clan && item.clan === profile.clan;
        const shared = item.interests.filter((i) => profile.interests.includes(i));
        const reason = sameClan
          ? `Also ${item.clan}`
          : shared.length > 0
            ? `You both like ${shared.slice(0, 2).join(' and ').toLowerCase()}`
            : null;
        return (
          <View style={s.row}>
            <Pressable
              style={s.rowMain}
              accessibilityRole="button"
              accessibilityLabel={[`@${item.username}`, item.display_name, item.clan, reason]
                .filter(Boolean)
                .join(', ')}
              onPress={() => openProfile(item.id)}
            >
              <Avatar url={item.avatar_url} name={item.display_name} size={48} />
              <View style={{ marginLeft: spacing.md, flex: 1 }}>
                <Text style={s.rowName}>@{item.username}</Text>
                <Text style={s.muted} numberOfLines={1}>
                  {item.display_name}
                </Text>
                {reason ? (
                  <Text style={s.reason} numberOfLines={1}>
                    {reason}
                  </Text>
                ) : null}
              </View>
            </Pressable>
            {item.clan ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Show only ${item.clan}`}
                onPress={() => setClanFilter(item.clan)}
                hitSlop={8}
                style={s.clanChip}
              >
                <Text style={s.clan}>{item.clan}</Text>
              </Pressable>
            ) : null}
          </View>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  happening: { paddingTop: spacing.md, paddingBottom: spacing.sm },
  eventWrap: { marginHorizontal: -spacing.md },
  channel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
  },
  channelIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelName: { fontSize: 16, fontWeight: '700', color: colors.text },
  seeAll: { alignSelf: 'flex-start', paddingBottom: spacing.md },
  seeAllText: { fontSize: 14, fontWeight: '600', color: colors.sky },
  newWrap: { paddingTop: spacing.md, marginHorizontal: -spacing.md },
  newRow: { paddingHorizontal: spacing.md, gap: spacing.md, paddingBottom: spacing.sm },
  newPerson: { alignItems: 'center', width: 70 },
  newBadge: {
    marginTop: -10,
    backgroundColor: colors.accent,
    color: colors.primaryText,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  newName: { fontSize: 13, color: colors.text, marginTop: 4, maxWidth: 70 },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.4,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: spacing.sm,
  },
  filterText: { color: colors.primaryText, fontWeight: '600', fontSize: 14 },
  errorBox: { backgroundColor: colors.surface, borderRadius: 14, padding: spacing.md, marginTop: spacing.md },
  errorText: { color: colors.text, fontSize: 15 },
  retry: { alignSelf: 'flex-start', marginTop: spacing.sm, paddingVertical: 6 },
  retryText: { color: colors.sky, fontWeight: '700', fontSize: 15 },
  empty: { paddingVertical: spacing.md, gap: spacing.sm },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  inviteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: spacing.xs,
  },
  inviteText: { color: colors.primaryText, fontWeight: '600', fontSize: 15 },
  muted: { color: colors.muted, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  rowName: { fontSize: 15, fontWeight: '600', color: colors.text },
  reason: { fontSize: 13, fontWeight: '500', color: colors.accent, marginTop: 1 },
  clanChip: {
    marginLeft: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  clan: { fontSize: 13, fontWeight: '500', color: colors.text },
});
