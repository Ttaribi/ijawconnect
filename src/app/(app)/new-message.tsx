import { FontAwesome6 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/Text';

import { Avatar, Button } from '@/components/ui';
import { createGroupChat, getOrCreateDm, searchMembers } from '@/lib/messages';
import { colors, spacing } from '@/lib/theme';
import type { MemberSummary } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

export default function NewMessage() {
  const { session } = useAuth();
  const myId = session?.user.id ?? '';
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MemberSummary[]>([]);
  const [selected, setSelected] = useState<MemberSummary[]>([]);
  const [groupName, setGroupName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      searchMembers(query, myId)
        .then((r) => active && setResults(r))
        .catch(() => active && setResults([]));
    }, 250);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [query, myId]);

  const isGroup = selected.length > 1;
  const toggle = (m: MemberSummary) =>
    setSelected((prev) => (prev.some((x) => x.id === m.id) ? prev.filter((x) => x.id !== m.id) : [...prev, m]));

  async function start() {
    if (selected.length === 0) return;
    if (isGroup && !groupName.trim()) {
      Alert.alert('Name your group', 'Give the group chat a name so everyone knows what it is.');
      return;
    }
    setBusy(true);
    try {
      const id = isGroup
        ? await createGroupChat(groupName.trim(), selected.map((m) => m.id))
        : await getOrCreateDm(selected[0].id);
      router.dismiss();
      router.push({ pathname: '/chat/[id]', params: { id } });
    } catch (e: any) {
      Alert.alert('Could not start the chat', e.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={s.searchRow}>
        <FontAwesome6 name="magnifying-glass" size={14} color={colors.muted} />
        <TextInput
          style={s.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search by name or username"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      {selected.length > 0 ? (
        <View style={s.selectedWrap}>
          {selected.map((m) => (
            <Pressable key={m.id} style={s.selectedChip} onPress={() => toggle(m)} accessibilityRole="button">
              <Text style={s.selectedText}>{m.display_name.split(' ')[0]}</Text>
              <FontAwesome6 name="xmark" size={12} color={colors.primaryText} />
            </Pressable>
          ))}
        </View>
      ) : null}

      {isGroup ? (
        <TextInput
          style={[s.search, s.groupName]}
          value={groupName}
          onChangeText={setGroupName}
          placeholder="Group name, e.g. Okrika youth DMV"
          placeholderTextColor={colors.muted}
          maxLength={60}
        />
      ) : null}

      <FlatList
        data={results}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={s.empty}>No members found.</Text>}
        renderItem={({ item }) => {
          const on = selected.some((x) => x.id === item.id);
          return (
            <Pressable style={s.row} onPress={() => toggle(item)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
              <Avatar url={item.avatar_url} name={item.display_name} size={44} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={s.name}>{item.display_name}</Text>
                <Text style={s.username}>@{item.username}</Text>
              </View>
              <View style={[s.check, on && s.checkOn]}>
                {on ? <FontAwesome6 name="check" size={12} color={colors.primaryText} /> : null}
              </View>
            </Pressable>
          );
        }}
      />

      {selected.length > 0 ? (
        <View style={s.footer}>
          <Button title={isGroup ? `Create group (${selected.length + 1})` : 'Chat'} onPress={start} busy={busy} />
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    margin: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: spacing.sm,
  },
  search: { flex: 1, paddingVertical: 10, fontSize: 16, color: colors.text },
  groupName: {
    flex: 0,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  selectedWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  selectedText: { color: colors.primaryText, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  username: { fontSize: 14, color: colors.muted },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
  footer: { padding: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
