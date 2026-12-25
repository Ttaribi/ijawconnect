import { FontAwesome6 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  Animated,
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { Text } from '@/components/Text';

import { EventComments } from '@/components/EventComments';
import { ActionButton } from '@/components/ProfileView';
import { Stripe } from '@/components/Stripe';
import { Avatar, AvatarStack } from '@/components/ui';
import { deleteEvent, fetchEvent, setRsvp, type EventDetail } from '@/lib/events';
import { formatEventRange } from '@/lib/format';
import { fetchMetros } from '@/lib/profiles';
import { colors, gradients, pickGradient, posterGradients, spacing } from '@/lib/theme';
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
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;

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
  const heroHeight = event.cover_url ? 320 : 230;
  const barOpacity = scrollY.interpolate({
    inputRange: [heroHeight - insets.top - 110, heroHeight - insets.top - 40],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      {/* Our own header: the page runs edge to edge under the status bar. */}
      <Stack.Screen options={{ headerShown: false }} />
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: spacing.xl * 2 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <View style={[s.hero, { height: heroHeight }]}>
          {event.cover_url ? (
            <Image
              source={{ uri: event.cover_url }}
              style={StyleSheet.absoluteFill}
              accessibilityLabel={`Cover photo for ${event.title}`}
            />
          ) : (
            <LinearGradient
              colors={pickGradient(posterGradients, event.id)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, s.heroFill]}
            >
              <Stripe height={4} repeats={2} style={{ width: 120 }} />
            </LinearGradient>
          )}
          {/* Darkens the top edge so the back button reads on any photo. */}
          <LinearGradient colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)']} style={s.heroShade} />
        </View>

        <LinearGradient colors={gradients.wash} style={s.sheet}>
          <Text style={s.title}>{event.title}</Text>
          <Text style={s.when}>{formatEventRange(event.starts_at, event.ends_at)}</Text>

          <View style={s.infoCard}>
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
                <Avatar url={event.organizer.avatar_url} name={event.organizer.display_name} size={26} />
                <Text style={s.info}>
                  Hosted by <Text style={{ fontWeight: '700' }}>{event.organizer.display_name}</Text>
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
          </View>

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

          <View style={s.goingHead}>
            {going.length > 0 ? <AvatarStack people={going} size={34} max={6} /> : null}
            <Text style={s.goingCount}>
              {going.length} going{interested.length > 0 ? `, ${interested.length} interested` : ''}
            </Text>
          </View>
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
        </LinearGradient>
      </Animated.ScrollView>

      {/* Fades in as the cover scrolls away, so the back button and status bar always have a backdrop. */}
      <Animated.View pointerEvents="none" style={[s.topBar, { height: insets.top + 52, opacity: barOpacity }]}>
        <Text style={s.topBarTitle} numberOfLines={1}>
          {event.title}
        </Text>
      </Animated.View>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.navigate('/events'))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={[s.glass, { top: insets.top + 7 }]}
      >
        <FontAwesome6 name="chevron-left" size={16} color="#FFFFFF" />
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  glass: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(20, 14, 8, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    left: spacing.md,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 15,
    paddingHorizontal: 64,
  },
  topBarTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  hero: { height: 320, backgroundColor: colors.surface },
  heroFill: { justifyContent: 'flex-end', padding: spacing.lg, paddingBottom: spacing.xl + spacing.md },
  heroShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 120 },
  sheet: {
    marginTop: -28,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: spacing.md,
    paddingTop: spacing.lg,
  },
  when: { fontSize: 17, fontWeight: '700', color: colors.primary, marginBottom: spacing.md },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.md,
    paddingBottom: spacing.sm,
    marginBottom: spacing.sm,
  },
  goingHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  goingCount: { fontSize: 16, fontWeight: '700', color: colors.text },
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
  title: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.6, lineHeight: 34, marginBottom: 6 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  info: { fontSize: 15, color: colors.text, flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  description: { fontSize: 15, lineHeight: 22, color: colors.text, marginTop: spacing.lg },
  heading: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  muted: { color: colors.muted, fontSize: 14 },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 6 },
  personName: { fontSize: 15, color: colors.text },
});
