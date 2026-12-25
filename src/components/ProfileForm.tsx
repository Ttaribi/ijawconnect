import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/Text';

import { Avatar, Button, ChipPicker, Field } from '@/components/ui';
import { CLANS, FAMILY_STATES, INTERESTS, SOCIAL_PLATFORMS, cleanHandle } from '@/lib/options';
import { fetchMetros, saveProfile, uploadAvatar } from '@/lib/profiles';
import { colors, spacing } from '@/lib/theme';
import type { Metro, ProfileWithLinks, SocialPlatform } from '@/lib/types';

const asOptions = (values: string[]) => values.map((v) => ({ id: v, label: v }));

export function ProfileForm({
  userId,
  initial,
  submitLabel,
  onSaved,
}: {
  userId: string;
  initial: ProfileWithLinks | null;
  submitLabel: string;
  onSaved: () => void;
}) {
  const [metros, setMetros] = useState<Metro[]>([]);
  const [username, setUsername] = useState(initial?.username ?? '');
  const [displayName, setDisplayName] = useState(initial?.display_name ?? '');
  const [bio, setBio] = useState(initial?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(initial?.avatar_url ?? null);
  const [metroId, setMetroId] = useState(initial?.metro_id ?? null);
  const [familyState, setFamilyState] = useState(initial?.family_state ?? null);
  const [familyTown, setFamilyTown] = useState(initial?.family_town ?? '');
  const [clan, setClan] = useState(initial?.clan ?? null);
  const [occupation, setOccupation] = useState(initial?.occupation ?? '');
  const [university, setUniversity] = useState(initial?.university ?? '');
  const [interests, setInterests] = useState<string[]>(initial?.interests ?? []);
  const [links, setLinks] = useState<Record<SocialPlatform, string>>(() => {
    const base = { instagram: '', tiktok: '', x: '', snapchat: '', linkedin: '' };
    for (const l of initial?.social_links ?? []) base[l.platform] = l.handle;
    return base;
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMetros()
      .then(setMetros)
      .catch((e) => Alert.alert('Could not load cities', String(e.message ?? e)));
  }, []);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    setUploading(true);
    try {
      setAvatarUrl(await uploadAvatar(userId, asset.uri, asset.mimeType));
    } catch (e: any) {
      Alert.alert('Upload failed', e.message ?? String(e));
    } finally {
      setUploading(false);
    }
  }

  async function submit() {
    const handle = username.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9._]{3,30}$/.test(handle)) {
      return Alert.alert('Pick a username', 'Use 3 to 30 lowercase letters, numbers, dots or underscores.');
    }
    if (!displayName.trim()) return Alert.alert('Add your name', 'Your name is how other members find you.');
    if (!metroId) return Alert.alert('Pick your city', 'Choose where you are based so you can find people nearby.');

    setSaving(true);
    try {
      await saveProfile(userId, {
        username: handle,
        display_name: displayName.trim(),
        bio: bio.trim() || null,
        avatar_url: avatarUrl,
        metro_id: metroId,
        family_state: familyState,
        family_town: familyTown.trim() || null,
        clan,
        occupation: occupation.trim() || null,
        university: university.trim() || null,
        interests,
        visibility: initial?.visibility ?? 'members',
        social_links: SOCIAL_PLATFORMS.map((p) => ({ platform: p.id, handle: cleanHandle(links[p.id]) })),
      });
      onSaved();
    } catch (e: any) {
      const taken = e.code === '23505' && String(e.message).includes('username');
      Alert.alert(
        taken ? 'Username taken' : 'Could not save your profile',
        taken ? 'Someone already has that username. Try another one.' : (e.message ?? String(e)),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={pickPhoto}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          style={{ alignItems: 'center', marginBottom: spacing.lg }}
        >
          <Avatar url={avatarUrl} name={displayName || '?'} size={96} />
          <Text style={{ color: colors.primary, marginTop: spacing.sm, fontWeight: '600' }}>
            {uploading ? 'Uploading…' : avatarUrl ? 'Change photo' : 'Add a photo'}
          </Text>
        </Pressable>

        <Field
          label="Username"
          value={username}
          onChangeText={(t) => setUsername(t.toLowerCase().replace(/\s/g, ''))}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="e.g. tamuno.b"
        />
        <Field label="Name" value={displayName} onChangeText={setDisplayName} placeholder="What people call you" />
        <Field
          label="Bio"
          value={bio}
          onChangeText={setBio}
          placeholder="A line or two about you"
          multiline
          maxLength={300}
        />

        <Field
          label="Occupation"
          value={occupation}
          onChangeText={setOccupation}
          placeholder="e.g. Nurse, software engineer, student"
          maxLength={100}
        />
        <Field
          label="University"
          value={university}
          onChangeText={setUniversity}
          placeholder="e.g. University of Houston"
          maxLength={100}
        />

        <ChipPicker
          label="Where are you based?"
          options={metros.map((m) => ({ id: m.id, label: m.name }))}
          selected={metroId ? [metroId] : []}
          onChange={(v) => setMetroId(v[0] ?? null)}
        />

        <Text style={{ fontSize: 18, fontWeight: '700', marginVertical: spacing.sm, color: colors.text }}>
          Where is your family from?
        </Text>
        <ChipPicker
          label="State in Nigeria"
          options={asOptions(FAMILY_STATES)}
          selected={familyState ? [familyState] : []}
          onChange={(v) => setFamilyState(v[0] ?? null)}
        />
        <Field label="Town or community" value={familyTown} onChangeText={setFamilyTown} placeholder="e.g. Okrika" />
        <ChipPicker
          label="Ijaw clan"
          options={asOptions(CLANS)}
          selected={clan ? [clan] : []}
          onChange={(v) => setClan(v[0] ?? null)}
        />

        <ChipPicker
          label="Interests"
          options={asOptions(INTERESTS)}
          selected={interests}
          onChange={setInterests}
          multiple
        />

        <Text style={{ fontSize: 18, fontWeight: '700', marginVertical: spacing.sm, color: colors.text }}>
          Your socials (optional)
        </Text>
        {SOCIAL_PLATFORMS.map((p) => (
          <Field
            key={p.id}
            label={p.label}
            value={links[p.id]}
            onChangeText={(t) => setLinks((prev) => ({ ...prev, [p.id]: t }))}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="@handle"
          />
        ))}

        <View style={{ marginTop: spacing.md }}>
          <Button title={submitLabel} onPress={submit} busy={saving} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
