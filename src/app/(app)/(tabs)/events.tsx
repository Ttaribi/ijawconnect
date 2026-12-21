import { FontAwesome6 } from '@expo/vector-icons';
import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, SectionList, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';

import { EventCard } from '@/components/EventCard';
import { fetchUpcomingEvents } from '@/lib/events';
import { fetchMetros } from '@/lib/profiles';
import { centered, columns, useWide } from '@/lib/layout';
import { colors, spacing } from '@/lib/theme';
import type { EventItem, Metro } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

type Section = { key: string; title: string; mine: boolean; data: EventItem[] };

/** Your city first, then every other region that has events, in the usual city order. */
function buildSections(events: EventItem[], metros: Metro[], myMetro: string | null): Section[] {
  const name = (id: string) => metros.find((m) => m.id === id)?.name ?? 'Other';
  const mine: Section = {
    key: 'mine',
    title: myMetro ? `In ${name(myMetro)}` : 'Near you',
    mine: true,
    data: events.filter((e) => e.metro_id === myMetro),
  };
  const others = metros
    .filter((m) => m.id !== myMetro)
    .map((m) => ({ key: m.id, title: m.name, mine: false, data: events.filter((e) => e.metro_id === m.id) }))
    .filter((sec) => sec.data.length > 0);
  return [mine, ...others];
}

export default function Events() {
  const wide = useWide();
  const { profile } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [metros, setMetros] = useState<Metro[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [e, m] = await Promise.all([fetchUpcomingEvents(), fetchMetros()]);
      setEvents(e);
      setMetros(m);
    } catch (err: any) {
      setError(err.message ?? String(err));
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const sections = buildSections(events, metros, profile?.metro_id ?? null);
  const metroName = (id: string) => metros.find((m) => m.id === id)?.name ?? null;
  const otherCount = sections.slice(1).reduce((n, sec) => n + sec.data.length, 0);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/new-event')}
              accessibilityRole="button"
              accessibilityLabel="Create event"
              style={{ paddingHorizontal: spacing.md }}
            >
              <FontAwesome6 name="plus" size={22} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <SectionList
        style={{ backgroundColor: colors.background }}
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[{ paddingBottom: spacing.xl }, wide && centered(columns.feed)]}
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
        ListHeaderComponent={error ? <Text style={s.error}>{error}</Text> : undefined}
        renderSectionHeader={({ section }) => (
          <View style={s.sectionHeader}>
            {!section.mine && section === sections[1] ? <Text style={s.allRegions}>All regions</Text> : null}
            <Text style={section.mine ? s.mineTitle : s.otherTitle}>{section.title}</Text>
          </View>
        )}
        renderSectionFooter={({ section }) =>
          section.mine && section.data.length === 0 && loaded ? (
            <View style={s.emptyCard}>
              <Text style={s.emptyTitle}>Nothing planned here yet</Text>
              <Text style={s.muted}>Start something: a hangout, a watch party, an Okrika speaking night.</Text>
              <Pressable style={s.emptyButton} onPress={() => router.push('/new-event')} accessibilityRole="button">
                <Text style={s.emptyButtonText}>Create an event</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item, section }) => (
          <EventCard event={item} cityName={section.mine ? null : metroName(item.metro_id)} />
        )}
        ListFooterComponent={
          loaded && otherCount === 0 ? <Text style={[s.muted, s.footer]}>No events in other regions yet.</Text> : undefined
        }
      />
    </>
  );
}

const s = StyleSheet.create({
  sectionHeader: { paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  allRegions: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.muted,
    marginBottom: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  mineTitle: { fontSize: 22, fontWeight: '700', color: colors.text },
  otherTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 14 },
  footer: { textAlign: 'center', marginTop: spacing.lg },
  error: { color: colors.danger, padding: spacing.md },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    marginHorizontal: spacing.md,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  emptyButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 10,
  },
  emptyButtonText: { color: colors.primaryText, fontWeight: '600' },
});
