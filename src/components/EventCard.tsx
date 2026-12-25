import { FontAwesome6 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Stripe } from '@/components/Stripe';
import { Text } from '@/components/Text';
import { AvatarStack } from '@/components/ui';
import { dayOfMonth, formatEventDate, monthShort } from '@/lib/format';
import { colors, isDark, pickGradient, posterGradients, spacing } from '@/lib/theme';
import type { EventItem } from '@/lib/types';

/**
 * Poster-style event card: the cover (or a warm gradient with the title on it),
 * a date badge, then when and where, and the faces of who's going.
 */
export function EventCard({ event, cityName }: { event: EventItem; cityName: string | null }) {
  const people = event.going_people ?? [];
  return (
    <Pressable
      style={({ pressed }) => [s.card, pressed && { transform: [{ scale: 0.99 }], opacity: 0.95 }]}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${formatEventDate(event.starts_at)}, ${event.venue}, ${event.going_count} going`}
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
    >
      <View style={s.poster}>
        {event.cover_url ? (
          <Image source={{ uri: event.cover_url }} style={StyleSheet.absoluteFill} accessible={false} />
        ) : (
          <LinearGradient
            colors={pickGradient(posterGradients, event.id)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, s.posterFill]}
          >
            <Text style={s.posterTitle} numberOfLines={2}>
              {event.title}
            </Text>
            <Stripe height={3} repeats={1} style={{ width: 56, marginTop: spacing.sm, opacity: 0.9 }} />
          </LinearGradient>
        )}
        <View style={s.badge}>
          <Text style={s.badgeMonth}>{monthShort(event.starts_at)}</Text>
          <Text style={s.badgeDay}>{dayOfMonth(event.starts_at)}</Text>
        </View>
      </View>

      <View style={s.body}>
        {event.cover_url ? (
          <Text style={s.title} numberOfLines={2}>
            {event.title}
          </Text>
        ) : null}
        <Text style={s.when}>{formatEventDate(event.starts_at)}</Text>
        <Text style={s.meta} numberOfLines={1}>
          <FontAwesome6 name="location-dot" size={12} color={colors.muted} /> {event.venue}
          {cityName ? `, ${cityName}` : ''}
        </Text>
        {event.going_count > 0 ? (
          <View style={s.goingRow}>
            {people.length > 0 ? <AvatarStack people={people} size={24} max={4} /> : null}
            <Text style={s.going}>{event.going_count} going</Text>
          </View>
        ) : (
          <Text style={[s.meta, { marginTop: spacing.sm }]}>Be the first to say you're going</Text>
        )}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    overflow: 'hidden',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#0F1D28',
    borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
    borderColor: colors.border,
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  poster: { height: 150, justifyContent: 'flex-end' },
  posterFill: { justifyContent: 'flex-end', padding: spacing.md },
  posterTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4, lineHeight: 28 },
  badge: {
    position: 'absolute',
    top: spacing.sm + 4,
    left: spacing.sm + 4,
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
  },
  badgeMonth: { fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 0.5 },
  badgeDay: { fontSize: 20, fontWeight: '800', color: colors.text, lineHeight: 22 },
  body: { padding: spacing.md, paddingTop: spacing.sm + 4 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text, letterSpacing: -0.3, marginBottom: 2 },
  when: { fontSize: 14, fontWeight: '600', color: colors.primary },
  meta: { fontSize: 14, color: colors.muted, marginTop: 3 },
  goingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm + 2 },
  going: { fontSize: 14, color: colors.text, fontWeight: '700' },
});
