import { FontAwesome6 } from '@expo/vector-icons';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fetchEventSummary } from '@/lib/events';
import { formatChatTime, formatEventDate, plural } from '@/lib/format';
import {
  conversationTitle,
  fetchConversation,
  fetchMessages,
  joinConversation,
  sendMessage,
  subscribeToMessages,
} from '@/lib/messages';
import { colors, spacing } from '@/lib/theme';
import type { Conversation, EventItem, Message } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const myId = session?.user.id ?? '';
  const insets = useSafeAreaInsets();

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]); // newest first
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchConversation(id, myId), fetchMessages(id)])
      .then(([c, m]) => {
        if (!active) return;
        setConversation(c);
        setMessages(m);
      })
      .catch((e) => Alert.alert('Could not load chat', e.message ?? String(e)))
      .finally(() => active && setLoading(false));

    const unsubscribe = subscribeToMessages(id, (m) =>
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [m, ...prev])),
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [id, myId]);

  const names = new Map(conversation?.members.map((m) => [m.id, m.display_name.split(' ')[0]]) ?? []);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const m = await sendMessage(id, myId, body);
      setDraft('');
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [m, ...prev]));
    } catch (e: any) {
      Alert.alert('Message not sent', e.message ?? String(e));
    } finally {
      setSending(false);
    }
  }

  const [joining, setJoining] = useState(false);
  async function join() {
    setJoining(true);
    try {
      await joinConversation(id);
      setConversation(await fetchConversation(id, myId));
    } catch (e: any) {
      Alert.alert('Could not join', e.message ?? String(e));
    } finally {
      setJoining(false);
    }
  }

  const title = conversation ? conversationTitle(conversation, myId) : '';
  const subtitle = conversation?.is_group ? plural(conversation.member_count, 'member') : undefined;
  const canPost = !conversation || conversation.joined;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <Stack.Screen
        options={{
          // A plain title works on every platform. iOS's native header can drop a custom
          // title view, so the name-plus-subtitle version is only used on web.
          title,
          headerTitle:
            Platform.OS === 'web'
              ? () => (
            <View style={{ alignItems: 'center' }}>
              <Text style={s.headerTitle} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? <Text style={s.headerSub}>{subtitle}</Text> : null}
            </View>
                )
              : undefined,
        }}
      />
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: spacing.md }}
          ListEmptyComponent={
            <Text style={[s.meta, { textAlign: 'center', transform: [{ scaleY: -1 }] }]}>
              No messages yet. Say hello!
            </Text>
          }
          renderItem={({ item, index }) => {
            const mine = item.sender_id === myId;
            const older = messages[index + 1];
            const showName = conversation?.is_group && !mine && older?.sender_id !== item.sender_id;
            return (
              <View style={[s.bubbleRow, mine ? { justifyContent: 'flex-end' } : null]}>
                <View style={[s.bubble, mine ? s.mine : s.theirs]}>
                  {showName ? <Text style={s.sender}>{names.get(item.sender_id) ?? 'Member'}</Text> : null}
                  {item.event_id ? null : (
                    <Text style={[s.body, mine ? { color: colors.primaryText } : null]}>{item.body}</Text>
                  )}
                  {item.event_id ? <EventLink eventId={item.event_id} mine={mine} /> : null}
                  <Text style={[s.time, mine ? { color: colors.primaryText, opacity: 0.75 } : null]}>
                    {formatChatTime(item.created_at)}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
      {canPost ? (
        <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
          <TextInput
            style={s.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Message…"
            placeholderTextColor={colors.muted}
            multiline
            maxLength={2000}
            onKeyPress={(e: any) => {
              // On web, Enter sends and Shift+Enter adds a new line.
              if (Platform.OS === 'web' && e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <Pressable
            onPress={send}
            disabled={!draft.trim() || sending}
            accessibilityRole="button"
            accessibilityLabel="Send"
            style={[s.send, (!draft.trim() || sending) && { opacity: 0.4 }]}
          >
            <FontAwesome6 name="paper-plane" size={16} color={colors.primaryText} />
          </Pressable>
        </View>
      ) : (
        <View style={[s.joinBar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
          {conversation?.description ? <Text style={s.joinDesc}>{conversation.description}</Text> : null}
          <Pressable onPress={join} disabled={joining} style={[s.joinButton, joining && { opacity: 0.6 }]} accessibilityRole="button">
            <Text style={s.joinText}>{joining ? 'Joining…' : `Join ${conversation?.kind === 'channel' ? 'channel' : 'community'}`}</Text>
          </Pressable>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

/**
 * An event posted into the chat. It loads the event itself, so edits show the
 * current title and a cancelled event says so instead of linking nowhere.
 */
function EventLink({ eventId, mine }: { eventId: string; mine: boolean }) {
  const [event, setEvent] = useState<Pick<EventItem, 'id' | 'title' | 'starts_at'> | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchEventSummary(eventId)
        .then((e) => active && setEvent(e))
        .catch(() => active && setEvent(null));
      return () => {
        active = false;
      };
    }, [eventId]),
  );

  const tint = mine ? { color: colors.primaryText } : null;
  if (event === undefined) return <Text style={[s.body, tint]}>New event</Text>;
  if (event === null) return <Text style={[s.body, tint, { opacity: 0.75 }]}>This event was cancelled.</Text>;

  return (
    <View>
      <Text style={[s.eventKicker, tint]}>New event</Text>
      <Text style={[s.body, tint, { fontWeight: '700' }]}>{event.title}</Text>
      <Text style={[s.eventWhen, tint]}>{formatEventDate(event.starts_at)}</Text>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`View event ${event.title}`}
        onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
        style={[s.eventLink, mine ? s.eventLinkMine : null]}
      >
        <FontAwesome6 name="calendar" size={13} color={mine ? colors.primaryText : colors.text} />
        <Text style={[s.eventLinkText, tint]}>View event</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  eventKicker: { fontSize: 12, fontWeight: '600', color: colors.muted, marginBottom: 2 },
  eventWhen: { fontSize: 13, color: colors.muted, marginTop: 2 },
  eventLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.background,
  },
  eventLinkMine: { backgroundColor: 'rgba(255, 255, 255, 0.18)' },
  eventLinkText: { fontSize: 14, fontWeight: '700', color: colors.text },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text, maxWidth: 240 },
  headerSub: { fontSize: 12, color: colors.muted },
  bubbleRow: { flexDirection: 'row', marginVertical: 3 },
  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  mine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: colors.surface, borderBottomLeftRadius: 4 },
  sender: { fontSize: 12, fontWeight: '700', color: colors.primary, marginBottom: 2 },
  body: { fontSize: 16, color: colors.text, lineHeight: 21 },
  time: { fontSize: 11, color: colors.muted, marginTop: 2, alignSelf: 'flex-end' },
  meta: { color: colors.muted, fontSize: 14 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
    color: colors.text,
  },
  joinBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  joinDesc: { color: colors.muted, fontSize: 14, textAlign: 'center', marginBottom: spacing.sm },
  joinButton: { backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  joinText: { color: colors.primaryText, fontWeight: '700', fontSize: 16 },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
