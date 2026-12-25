import { FontAwesome6 } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Text } from '@/components/Text';

import { EventComments } from '@/components/EventComments';
import { ActionButton } from '@/components/ProfileView';
import { Avatar } from '@/components/ui';
import { deleteEvent, fetchEvent, setRsvp, type EventDetail } from '@/lib/events';
import { formatEventRange } from '@/lib/format';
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
  // Cancelling asks for a second tap inline; Alert dialogs don't show on web.
  const [confirmCancel, setConfirmCancel] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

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

  // Reload when coming back from the edit screen.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function cancelEvent() {
    if (!event) return;
    setSaving(true);
    try {
      await deleteEvent(event.id);
      router.back();
    } catch (e: any) {
      Alert.alert('Could not cancel the event', e.message ?? String(e));
      setSaving(false);
    }
  }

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
  const isHost = event.organizer_id === myId;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        ref={scrollRef}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl * 2 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {event.cover_url ? (
          <Image
            source={{ uri: event.cover_url }}
            style={s.cover}
            accessibilityLabel={`Cover photo for ${event.title}`}
          />
        ) : null}
        <Text style={s.title}>{event.title}</Text>

        <View style={s.infoRow}>
          <FontAwesome6 name="calendar" size={15} color={colors.primary} />
          <Text style={s.info}>{formatEventRange(event.starts_at, event.ends_at)}</Text>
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

        {event.link_url ? (
          <Pressable style={s.infoRow} onPress={() => Linking.openURL(event.link_url!)} accessibilityRole="link">
            <FontAwesome6 name="ticket" size={15} color={colors.primary} />
            <Text style={[s.info, s.linkText]} numberOfLines={1}>
              Tickets and RSVP
            </Text>
          </Pressable>
        ) : null}

        {isHost ? (
          <>
            <View style={s.actions}>
              <ActionButton
                title="Edit event"
                primary
                onPress={() => router.push({ pathname: '/edit-event/[id]', params: { id: event.id } })}
              />
              <ActionButton
                title={confirmCancel ? 'Keep it' : 'Cancel event'}
                onPress={() => setConfirmCancel((c) => !c)}
              />
            </View>
            {confirmCancel ? (
              <View style={s.confirm}>
                <Text style={s.confirmText}>Cancel this event? It will be removed for everyone who RSVPed.</Text>
                <Pressable onPress={cancelEvent} disabled={saving} accessibilityRole="button" style={s.confirmButton}>
                  <Text style={s.confirmButtonText}>Yes, cancel the event</Text>
                </Pressable>
              </View>
            ) : null}
          </>
        ) : (
          <View style={s.actions}>
            <ActionButton
              title={mine === 'going' ? "✓ You're going" : 'Going'}
              primary={mine !== 'interested'}
              onPress={() => choose('going')}
            />
            <ActionButton
              title={mine === 'interested' ? '✓ Interested' : 'Interested'}
              onPress={() => choose('interested')}
            />
          </View>
        )}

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
        <EventComments
          eventId={event.id}
          myId={myId}
          isHost={isHost}
          onComposerFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300)}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 14,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  linkText: { color: colors.sky, fontWeight: '600' },
  confirm: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  confirmText: { color: colors.text, fontSize: 15 },
  confirmButton: {
    alignSelf: 'flex-start',
    backgroundColor: colors.danger,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  confirmButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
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
