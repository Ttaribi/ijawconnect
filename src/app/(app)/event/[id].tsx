import { FontAwesome6 } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';

import { ActionButton } from '@/components/ProfileView';
import { Avatar } from '@/components/ui';
import { fetchEvent, setRsvp, type EventDetail } from '@/lib/events';
import { formatEventDate } from '@/lib/format';
import { fetchMetros } from '@/lib/profiles';
import { colors, spacing } from '@/lib/theme';
import type { RsvpStatus } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const myId = session?.user.id ?? '';
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [cityName, setCityName] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [e, metros] = await Promise.all([fetchEvent(id), fetchMetros()]);
      setEvent(e);
      setCityName(metros.find((m) => m.id === e?.metro_id)?.name ?? null);
      setState(e ? 'ready' : 'missing');
    } catch {
      setState('error');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const mine = event?.attendees.find((a) => a.id === myId)?.status ?? null;

  async function choose(status: RsvpStatus) {
    if (!event || saving) return;
    setSaving(true);
    try {
      await setRsvp(event.id, myId, mine === status ? null : status);
      await load();
    } catch (e: any) {
      Alert.alert('Could not update your RSVP', e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  if (state === 'loading') return <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />;
  if (state !== 'ready' || !event) {
    return (
      <Text style={[s.muted, { padding: spacing.lg }]}>
        {state === 'missing' ? "This event isn't available." : "Couldn't load this event. Try again."}
      </Text>
    );
  }

  const going = event.attendees.filter((a) => a.status === 'going');
  const interested = event.attendees.filter((a) => a.status === 'interested');

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.md }}>
      <Text style={s.title}>{event.title}</Text>

      <View style={s.infoRow}>
        <FontAwesome6 name="calendar" size={15} color={colors.primary} />
        <Text style={s.info}>{formatEventDate(event.starts_at)}</Text>
      </View>
      <View style={s.infoRow}>
        <FontAwesome6 name="location-dot" size={15} color={colors.primary} />
        <Text style={s.info}>
          {event.venue}
          {cityName ? `, ${cityName}` : ''}
        </Text>
      </View>
      {event.organizer ? (
        <Pressable
          style={s.infoRow}
          onPress={() => router.push({ pathname: '/profile/[id]', params: { id: event.organizer!.id } })}
          accessibilityRole="link"
        >
          <FontAwesome6 name="user" size={15} color={colors.primary} />
          <Text style={s.info}>
            Hosted by <Text style={{ fontWeight: '700' }}>@{event.organizer.username}</Text>
          </Text>
        </Pressable>
      ) : null}

      <View style={s.actions}>
        <ActionButton title={mine === 'going' ? "✓ You're going" : 'Going'} primary={mine !== 'interested'} onPress={() => choose('going')} />
        <ActionButton title={mine === 'interested' ? '✓ Interested' : 'Interested'} onPress={() => choose('interested')} />
      </View>

      {event.description ? <Text style={s.description}>{event.description}</Text> : null}

      <Text style={s.heading}>
        {going.length} going{interested.length > 0 ? `, ${interested.length} interested` : ''}
      </Text>
      {going.length === 0 ? <Text style={s.muted}>Be the first to say you're going.</Text> : null}
      {going.map((a) => (
        <Pressable
          key={a.id}
          style={s.person}
          onPress={() => router.push({ pathname: '/profile/[id]', params: { id: a.id } })}
          accessibilityRole="button"
        >
          <Avatar url={a.avatar_url} name={a.display_name} size={36} />
          <Text style={s.personName}>{a.display_name}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  info: { fontSize: 15, color: colors.text, flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  description: { fontSize: 15, lineHeight: 22, color: colors.text, marginTop: spacing.lg },
  heading: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  muted: { color: colors.muted, fontSize: 14 },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 6 },
  personName: { fontSize: 15, color: colors.text },
});
