import { FontAwesome6 } from '@expo/vector-icons';
import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';

import { Avatar } from '@/components/ui';
import { formatChatTime, plural } from '@/lib/format';
import { conversationTitle, fetchConversations, fetchDiscoverable } from '@/lib/messages';
import { centered, columns, useWide } from '@/lib/layout';
import { colors, spacing } from '@/lib/theme';
import type { Conversation } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

type Tab = 'chats' | 'channels';
type Row = { type: 'conversation'; c: Conversation } | { type: 'heading'; title: string; key: string };

const openChat = (id: string) => router.push({ pathname: '/chat/[id]', params: { id } });

export default function Messages() {
  const wide = useWide();
  const { session, profile } = useAuth();
  const myId = session?.user.id ?? '';
  const [tab, setTab] = useState<Tab>('chats');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [discover, setDiscover] = useState<Conversation[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!myId) return;
    setError(null);
    try {
      const [mine, open] = await Promise.all([fetchConversations(myId), fetchDiscoverable(myId)]);
      setConversations(mine);
      setDiscover(open);
    } catch (e: any) {
      setError(e.message ?? String(e));
    } finally {
      setLoaded(true);
    }
  }, [myId]);

  // Reload whenever the tab comes back into view, e.g. after sending a message.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const chats = conversations.filter((c) => c.kind === 'dm' || c.kind === 'group');
  const joined = conversations.filter((c) => c.kind === 'channel' || c.kind === 'community');
  // Your own city's channel first, then other city channels, then communities.
  const rank = (c: Conversation) => (c.kind === 'channel' ? (c.metro_id === profile?.metro_id ? 0 : 1) : 2);
  const toJoin = [...discover].sort((a, b) => rank(a) - rank(b));

  const rows: Row[] =
    tab === 'chats'
      ? chats.map((c) => ({ type: 'conversation', c }))
      : [
          ...(joined.length ? [{ type: 'heading' as const, title: 'Your channels', key: 'h-joined' }] : []),
          ...joined.map((c) => ({ type: 'conversation' as const, c })),
          ...(toJoin.length ? [{ type: 'heading' as const, title: 'Discover', key: 'h-discover' }] : []),
          ...toJoin.map((c) => ({ type: 'conversation' as const, c })),
        ];

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              onPress={() => router.push(tab === 'chats' ? '/new-message' : '/new-community')}
              accessibilityRole="button"
              accessibilityLabel={tab === 'chats' ? 'New message' : 'Create a community'}
              style={{ paddingHorizontal: spacing.md }}
            >
              <FontAwesome6 name={tab === 'chats' ? 'pen-to-square' : 'plus'} size={20} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <View style={[s.segment, wide && { alignSelf: 'center', width: columns.feed - 2 * spacing.md }]}>
        {(['chats', 'channels'] as Tab[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[s.segmentItem, tab === t && s.segmentOn]}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
          >
            <Text style={[s.segmentText, tab === t && s.segmentTextOn]}>{t === 'chats' ? 'Chats' : 'Channels'}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={wide ? centered(columns.feed) : undefined}
        data={rows}
        keyExtractor={(r) => (r.type === 'heading' ? r.key : r.c.id)}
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
        ListEmptyComponent={
          loaded && !error ? (
            <View style={s.empty}>
              <FontAwesome6 name={tab === 'chats' ? 'paper-plane' : 'hashtag'} size={40} color={colors.muted} />
              <Text style={s.emptyTitle}>{tab === 'chats' ? 'No messages yet' : 'No channels yet'}</Text>
              <Text style={s.muted}>
                {tab === 'chats'
                  ? 'Message someone or start a group chat with your people.'
                  : 'Create a community for your clan, school or crew.'}
              </Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) =>
          item.type === 'heading' ? (
            <Text style={s.heading}>{item.title}</Text>
          ) : (
            <ConversationRow c={item.c} myId={myId} />
          )
        }
      />
    </>
  );
}

function ConversationRow({ c, myId }: { c: Conversation; myId: string }) {
  const lead = c.members.find((m) => m.id !== myId);
  const isSpace = c.kind === 'channel' || c.kind === 'community';
  const preview = !c.joined
    ? c.description ?? plural(c.member_count, 'member')
    : c.last_message
      ? `${c.last_message.sender_id === myId ? 'You: ' : ''}${c.last_message.body}`
      : isSpace
        ? plural(c.member_count, 'member')
        : c.is_group
          ? plural(c.members.length, 'member')
          : 'Say hello';

  return (
    <Pressable style={s.row} accessibilityRole="button" onPress={() => openChat(c.id)}>
      {c.kind === 'dm' ? (
        <Avatar url={lead?.avatar_url ?? null} name={lead?.display_name ?? '?'} size={52} />
      ) : (
        <View style={s.icon}>
          <FontAwesome6
            name={c.kind === 'channel' ? 'hashtag' : c.kind === 'community' ? 'people-roof' : 'user-group'}
            size={18}
            color={colors.primary}
          />
        </View>
      )}
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={s.name} numberOfLines={1}>
          {conversationTitle(c, myId)}
          {c.kind === 'community' && !c.is_public ? '  🔒' : ''}
        </Text>
        <Text style={s.muted} numberOfLines={1}>
          {preview}
        </Text>
      </View>
      {!c.joined ? (
        <Text style={s.joinTag}>{plural(c.member_count, 'member')}</Text>
      ) : c.last_message ? (
        <Text style={s.time}>{formatChatTime(c.last_message.created_at)}</Text>
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 3,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
  },
  segmentItem: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segmentOn: { backgroundColor: colors.background },
  segmentText: { fontSize: 14, fontWeight: '600', color: colors.muted },
  segmentTextOn: { color: colors.text },
  heading: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 10 },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  muted: { fontSize: 14, color: colors.muted, marginTop: 2 },
  time: { fontSize: 12, color: colors.muted, marginLeft: spacing.sm },
  joinTag: { fontSize: 12, color: colors.muted, marginLeft: spacing.sm },
  error: { color: colors.danger, padding: spacing.md },
  empty: { alignItems: 'center', padding: spacing.xl, marginTop: spacing.xl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: spacing.md, marginBottom: spacing.xs },
});
