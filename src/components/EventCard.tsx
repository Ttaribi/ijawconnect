import { FontAwesome6 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';

import { dayOfMonth, formatEventDate, monthShort } from '@/lib/format';
import { colors, spacing } from '@/lib/theme';
import type { EventItem } from '@/lib/types';

export function EventCard({ event, cityName }: { event: EventItem; cityName: string | null }) {
  return (
    <Pressable
      style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
    >
      {event.cover_url ? <Image source={{ uri: event.cover_url }} style={s.cover} accessible={false} /> : null}
      <View style={s.body}>
        <View style={s.date}>
          <Text style={s.month}>{monthShort(event.starts_at)}</Text>
          <Text style={s.day}>{dayOfMonth(event.starts_at)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.title} numberOfLines={2}>
            {event.title}
          </Text>
          <Text style={s.meta} numberOfLines={1}>
            {formatEventDate(event.starts_at)}
          </Text>
          <Text style={s.meta} numberOfLines={1}>
            <FontAwesome6 name="location-dot" size={12} color={colors.muted} /> {event.venue}
            {cityName ? `, ${cityName}` : ''}
          </Text>
          {event.going_count > 0 ? <Text style={s.going}>{event.going_count} going</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  cover: { width: '100%', height: 130 },
  body: { flexDirection: 'row', padding: spacing.md, gap: spacing.md },
  date: {
    width: 52,
    height: 58,
    borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  month: { fontSize: 12, fontWeight: '700', color: colors.primary },
  day: { fontSize: 24, fontWeight: '800', color: colors.text, lineHeight: 26 },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.2,
  },
  meta: { fontSize: 13, color: colors.muted, marginTop: 3 },
  going: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 6,
  },
});
