import { FontAwesome6 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/Text';

import { Avatar, Button, ChipPicker, Field } from '@/components/ui';
import { createCommunity, searchMembers } from '@/lib/messages';
import { fetchMetros } from '@/lib/profiles';
import { colors, spacing } from '@/lib/theme';
import type { MemberSummary, Metro } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

export default function NewCommunity() {
  const { session, profile } = useAuth();
  const myId = session?.user.id ?? '';
  const [metros, setMetros] = useState<Metro[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [access, setAccess] = useState<'public' | 'invite'>('public');
  const [metroId, setMetroId] = useState<string | null>(profile?.metro_id ?? null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MemberSummary[]>([]);
  const [selected, setSelected] = useState<MemberSummary[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMetros().then(setMetros).catch(() => setMetros([]));
  }, []);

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

  const toggle = (m: MemberSummary) =>
    setSelected((prev) => (prev.some((x) => x.id === m.id) ? prev.filter((x) => x.id !== m.id) : [...prev, m]));

  async function submit() {
    if (name.trim().length < 3) return Alert.alert('Name your community', 'Use at least 3 characters.');
    setSaving(true);
    try {
      const id = await createCommunity({
        name: name.trim(),
        description: description.trim(),
        isPublic: access === 'public',
        metroId,
        memberIds: selected.map((m) => m.id),
      });
      router.dismiss();
      router.push({ pathname: '/chat/[id]', params: { id } });
    } catch (e: any) {
      Alert.alert('Could not create the community', e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Okrika youth Houston" maxLength={60} />
        <Field
          label="What's it about?"
          value={description}
          onChangeText={setDescription}
          placeholder="A line about who it's for"
          maxLength={300}
          multiline
        />
        <ChipPicker
          label="Who can join?"
          options={[
            { id: 'public', label: 'Anyone can join' },
            { id: 'invite', label: 'Invite only' },
          ]}
          selected={[access]}
          onChange={(v) => v[0] && setAccess(v[0] as 'public' | 'invite')}
        />
        <ChipPicker
          label="City (optional)"
          options={metros.filter((m) => m.id !== 'other').map((m) => ({ id: m.id, label: m.name }))}
          selected={metroId ? [metroId] : []}
          onChange={(v) => setMetroId(v[0] ?? null)}
        />

        <Text style={s.label}>Add people</Text>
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
        {results.slice(0, 8).map((m) => {
          const on = selected.some((x) => x.id === m.id);
          return (
            <Pressable key={m.id} style={s.row} onPress={() => toggle(m)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
              <Avatar url={m.avatar_url} name={m.display_name} size={36} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={s.name}>{m.display_name}</Text>
                <Text style={s.username}>@{m.username}</Text>
              </View>
              <View style={[s.check, on && s.checkOn]}>
                {on ? <FontAwesome6 name="check" size={12} color={colors.primaryText} /> : null}
              </View>
            </Pressable>
          );
        })}

        <View style={{ marginTop: spacing.lg }}>
          <Button title="Create community" onPress={submit} busy={saving} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  search: { flex: 1, paddingVertical: 10, fontSize: 16, color: colors.text },
  selectedWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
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
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  username: { fontSize: 13, color: colors.muted },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
