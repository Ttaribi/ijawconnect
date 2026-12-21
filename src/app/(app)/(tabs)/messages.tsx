import { FontAwesome6 } from '@expo/vector-icons';
import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { formatChatTime } from '@/lib/format';
import { conversationTitle, fetchConversations } from '@/lib/messages';
import { colors, spacing } from '@/lib/theme';
import type { Conversation } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

export default function Messages() {
  const { session } = useAuth();
  const myId = session?.user.id ?? '';
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setConversations(await fetchConversations());
    } catch (e: any) {
      setError(e.message ?? String(e));
    } finally {
      setLoaded(true);
    }
  }, []);

  // Reload whenever the tab comes back into view, e.g. after sending a message.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/new-message')}
              accessibilityRole="button"
              accessibilityLabel="New message"
              style={{ paddingHorizontal: spacing.md }}
            >
              <FontAwesome6 name="pen-to-square" size={20} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <FlatList
        style={{ backgroundColor: colors.background }}
        data={conversations}
        keyExtractor={(c) => c.id}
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
              <FontAwesome6 name="paper-plane" size={40} color={colors.muted} />
              <Text style={s.emptyTitle}>No messages yet</Text>
              <Text style={s.muted}>Message someone or start a group chat with your people.</Text>
              <Pressable style={s.emptyButton} onPress={() => router.push('/new-message')} accessibilityRole="button">
                <Text style={s.emptyButtonText}>New message</Text>
              </Pressable>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const others = item.members.filter((m) => m.id !== myId);
          const lead = others[0];
          const preview = item.last_message
            ? `${item.last_message.sender_id === myId ? 'You: ' : ''}${item.last_message.body}`
            : item.is_group
              ? `${item.members.length} members`
              : 'Say hello';
          return (
            <Pressable
              style={s.row}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id } })}
            >
              {item.is_group ? (
                <View style={s.groupIcon}>
                  <FontAwesome6 name="user-group" size={18} color={colors.primary} />
                </View>
              ) : (
                <Avatar url={lead?.avatar_url ?? null} name={lead?.display_name ?? '?'} size={52} />
              )}
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={s.name} numberOfLines={1}>
                  {conversationTitle(item, myId)}
                </Text>
                <Text style={s.muted} numberOfLines={1}>
                  {preview}
                </Text>
              </View>
              {item.last_message ? <Text style={s.time}>{formatChatTime(item.last_message.created_at)}</Text> : null}
            </Pressable>
          );
        }}
      />
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 10 },
  groupIcon: {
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
  error: { color: colors.danger, padding: spacing.md },
  empty: { alignItems: 'center', padding: spacing.xl, marginTop: spacing.xl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: spacing.md, marginBottom: spacing.xs },
  emptyButton: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyButtonText: { color: colors.primaryText, fontWeight: '600', fontSize: 15 },
});
