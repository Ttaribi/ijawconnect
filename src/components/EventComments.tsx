import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/Text';
import { Avatar } from '@/components/ui';
import { addEventComment, deleteEventComment, fetchEventComments, subscribeToEventComments } from '@/lib/events';
import { formatChatTime } from '@/lib/format';
import { colors, spacing } from '@/lib/theme';
import type { EventComment } from '@/lib/types';

/**
 * The comments area at the bottom of an event page: questions, carpools,
 * "who's bringing what". Authors can delete their own; the host can delete any.
 */
export function EventComments({
  eventId,
  myId,
  isHost,
  onComposerFocus,
}: {
  eventId: string;
  myId: string;
  isHost: boolean;
  /** Lets the page scroll the comment box into view above the keyboard. */
  onComposerFocus?: () => void;
}) {
  const [comments, setComments] = useState<EventComment[] | null>(null);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState(false);
  // Deleting asks for a second tap on the same comment; Alert dialogs don't show on web.
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setComments(await fetchEventComments(eventId));
      setError(false);
    } catch {
      setError(true);
    }
  }, [eventId]);

  useEffect(() => {
    load();
    return subscribeToEventComments(eventId, {
      onInsert: load,
      onDelete: (id) => setComments((prev) => prev?.filter((c) => c.id !== id) ?? null),
    });
  }, [eventId, load]);

  async function post() {
    const body = draft.trim();
    if (!body || posting) return;
    setPosting(true);
    try {
      const created = await addEventComment(eventId, myId, body);
      setComments((prev) => (prev?.some((c) => c.id === created.id) ? prev : [...(prev ?? []), created]));
      setDraft('');
    } catch (e: any) {
      Alert.alert('Could not post your comment', e.message ?? String(e));
    } finally {
      setPosting(false);
    }
  }

  async function remove(id: string) {
    try {
      await deleteEventComment(id);
      setComments((prev) => prev?.filter((c) => c.id !== id) ?? null);
    } catch (e: any) {
      Alert.alert('Could not delete the comment', e.message ?? String(e));
    } finally {
      setConfirmId(null);
    }
  }

  return (
    <View style={s.wrap}>
      <Text style={s.heading}>Comments{comments && comments.length > 0 ? ` (${comments.length})` : ''}</Text>

      {comments === null && !error ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.md }} />
      ) : null}
      {error ? (
        <Pressable onPress={load} accessibilityRole="button">
          <Text style={s.muted}>Couldn't load comments. Tap to try again.</Text>
        </Pressable>
      ) : null}
      {comments && comments.length === 0 ? (
        <Text style={s.muted}>No comments yet. Ask a question or say you're coming.</Text>
      ) : null}

      {comments?.map((c) => {
        const canDelete = c.author_id === myId || isHost;
        const confirming = confirmId === c.id;
        return (
          <View key={c.id} style={s.comment}>
            <Pressable
              onPress={() => c.author && router.push({ pathname: '/profile/[id]', params: { id: c.author.id } })}
              accessibilityRole="link"
              accessibilityLabel={c.author ? `@${c.author.username}'s profile` : 'Member'}
            >
              <Avatar url={c.author?.avatar_url ?? null} name={c.author?.display_name ?? '?'} size={34} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={s.meta}>
                <Text style={s.author}>@{c.author?.username ?? 'member'}</Text>
                {'  '}
                {formatChatTime(c.created_at)}
              </Text>
              <Text style={s.body}>{c.body}</Text>
              {canDelete ? (
                <View style={s.actions}>
                  <Pressable
                    onPress={() => setConfirmId(confirming ? null : c.id)}
                    accessibilityRole="button"
                    hitSlop={6}
                  >
                    <Text style={s.action}>{confirming ? 'Keep' : 'Delete'}</Text>
                  </Pressable>
                  {confirming ? (
                    <Pressable onPress={() => remove(c.id)} accessibilityRole="button" hitSlop={6}>
                      <Text style={[s.action, { color: colors.danger }]}>Yes, delete</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>
        );
      })}

      <View style={s.composer}>
        <TextInput
          style={s.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Add a comment…"
          placeholderTextColor={colors.muted}
          multiline
          maxLength={1000}
          accessibilityLabel="Add a comment"
          onFocus={onComposerFocus}
          onKeyPress={(e: any) => {
            // On web, Enter posts and Shift+Enter adds a new line, like the chat.
            if (Platform.OS === 'web' && e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
              e.preventDefault();
              post();
            }
          }}
        />
        <Pressable
          onPress={post}
          disabled={!draft.trim() || posting}
          accessibilityRole="button"
          accessibilityLabel="Post comment"
          style={[s.post, (!draft.trim() || posting) && { opacity: 0.4 }]}
        >
          <Text style={s.postText}>{posting ? 'Posting…' : 'Post'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  heading: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  muted: { color: colors.muted, fontSize: 14, marginBottom: spacing.sm },
  comment: { flexDirection: 'row', gap: spacing.sm + 4, paddingVertical: spacing.sm },
  meta: { fontSize: 13, color: colors.muted },
  author: { fontSize: 14, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, lineHeight: 21, color: colors.text, marginTop: 2 },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: 4 },
  action: { fontSize: 13, fontWeight: '600', color: colors.muted },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginTop: spacing.sm },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  post: {
    height: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  postText: { color: colors.primaryText, fontWeight: '700', fontSize: 15 },
});
