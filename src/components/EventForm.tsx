import { FontAwesome6 } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { DateTimeField } from '@/components/DateTimeField';
import { Text } from '@/components/Text';
import { Button, ChipPicker, Field, styles as ui } from '@/components/ui';
import type { EventInput } from '@/lib/events';
import { fetchMetros, uploadImage } from '@/lib/profiles';
import { colors, spacing } from '@/lib/theme';
import type { EventItem, Metro } from '@/lib/types';

/** Next Saturday at 7 PM, a sensible default for a hangout. */
function defaultStart(): Date {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(19, 0, 0, 0);
  return d;
}

const HOUR = 3600 * 1000;

/**
 * The create and edit form for events. On create it also offers to post the
 * event in the city chat, which is how people nearby hear about it.
 */
export function EventForm({
  userId,
  defaultMetroId,
  initial,
  submitLabel,
  onSubmit,
}: {
  userId: string;
  defaultMetroId: string | null;
  initial?: EventItem;
  submitLabel: string;
  onSubmit: (input: EventInput, shareToCity: boolean) => Promise<void>;
}) {
  const editing = !!initial;
  const [metros, setMetros] = useState<Metro[]>([]);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [venue, setVenue] = useState(initial?.venue ?? '');
  const [metroId, setMetroId] = useState<string | null>(initial?.metro_id ?? defaultMetroId);
  const [startsAt, setStartsAt] = useState(() => (initial ? new Date(initial.starts_at) : defaultStart()));
  const [endsAt, setEndsAt] = useState<Date | null>(initial?.ends_at ? new Date(initial.ends_at) : null);
  const [coverUrl, setCoverUrl] = useState<string | null>(initial?.cover_url ?? null);
  const [link, setLink] = useState(initial?.link_url ?? '');
  const [share, setShare] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMetros()
      .then(setMetros)
      .catch(() => setMetros([]));
  }, []);

  const metro = metros.find((m) => m.id === metroId);
  const hasChannel = !!metro && metro.id !== 'other';

  async function pickCover() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    setUploading(true);
    try {
      setCoverUrl(await uploadImage('event-covers', userId, asset.uri, asset.mimeType));
    } catch (e: any) {
      Alert.alert('Upload failed', e.message ?? String(e));
    } finally {
      setUploading(false);
    }
  }

  function changeStart(d: Date) {
    // Keep the same length when the start moves, so the end never lands before it.
    if (endsAt) setEndsAt(new Date(d.getTime() + (endsAt.getTime() - startsAt.getTime())));
    setStartsAt(d);
  }

  async function submit() {
    const cleanLink = link.trim();
    if (title.trim().length < 3) return Alert.alert('Add a title', 'Give your event a name of at least 3 characters.');
    if (venue.trim().length < 2) return Alert.alert('Add a place', 'Where is it happening?');
    if (!metroId) return Alert.alert('Pick a city', 'Choose which city the event is in.');
    if (!editing && startsAt.getTime() < Date.now()) {
      return Alert.alert('Check the date', 'The event needs to be in the future.');
    }
    if (endsAt && endsAt <= startsAt) return Alert.alert('Check the end time', 'The event has to end after it starts.');
    if (cleanLink && !/^https?:\/\/\S+\.\S+/.test(cleanLink)) {
      return Alert.alert('Check the link', 'Use a full web address starting with https://');
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          metro_id: metroId,
          title: title.trim(),
          description: description.trim() || null,
          venue: venue.trim(),
          starts_at: startsAt.toISOString(),
          ends_at: endsAt ? endsAt.toISOString() : null,
          cover_url: coverUrl,
          link_url: cleanLink || null,
        },
        !editing && share && hasChannel,
      );
    } catch (e: any) {
      Alert.alert(editing ? 'Could not save the event' : 'Could not create the event', e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xl * 2 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <Pressable
          onPress={pickCover}
          accessibilityRole="button"
          accessibilityLabel={coverUrl ? 'Change cover photo' : 'Add a cover photo'}
          style={[s.cover, !coverUrl && s.coverEmpty]}
        >
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <>
              <FontAwesome6 name="image" size={26} color={colors.muted} />
              <Text style={s.coverText}>{uploading ? 'Uploading…' : 'Add a cover photo'}</Text>
            </>
          )}
          {coverUrl ? (
            <View style={s.coverBadge}>
              <Text style={s.coverBadgeText}>{uploading ? 'Uploading…' : 'Change'}</Text>
            </View>
          ) : null}
        </Pressable>
        {coverUrl ? (
          <Pressable onPress={() => setCoverUrl(null)} accessibilityRole="button" style={s.removeCover}>
            <Text style={s.link}>Remove photo</Text>
          </Pressable>
        ) : null}

        <Field
          label="Title"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Okrika Day hangout"
          maxLength={100}
        />

        <DateTimeField
          label="Starts"
          value={startsAt}
          onChange={changeStart}
          minimumDate={editing ? new Date(Math.min(Date.now(), startsAt.getTime())) : undefined}
        />
        {endsAt ? (
          <>
            <DateTimeField label="Ends" value={endsAt} onChange={setEndsAt} minimumDate={startsAt} />
            <Pressable onPress={() => setEndsAt(null)} accessibilityRole="button" style={s.inlineAction}>
              <Text style={s.link}>Remove end time</Text>
            </Pressable>
          </>
        ) : (
          <Pressable
            onPress={() => setEndsAt(new Date(startsAt.getTime() + 3 * HOUR))}
            accessibilityRole="button"
            style={s.inlineAction}
          >
            <Text style={s.link}>+ Add an end time</Text>
          </Pressable>
        )}

        <Field
          label="Where"
          value={venue}
          onChangeText={setVenue}
          placeholder="Venue name and address"
          maxLength={200}
        />
        <ChipPicker
          label="City"
          options={metros.map((m) => ({ id: m.id, label: m.name }))}
          selected={metroId ? [metroId] : []}
          onChange={(v) => setMetroId(v[0] ?? null)}
        />
        <Field
          label="Details"
          value={description}
          onChangeText={setDescription}
          placeholder="What to expect, what to bring, dress code…"
          multiline
          maxLength={2000}
          style={{ minHeight: 100, textAlignVertical: 'top' }}
        />
        <Field
          label="Tickets or RSVP link (optional)"
          value={link}
          onChangeText={setLink}
          placeholder="https://"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          maxLength={500}
        />

        {!editing && hasChannel ? (
          <View style={[ui.field, s.shareRow]}>
            <View style={{ flex: 1 }}>
              <Text style={ui.label}>Post in the {metro!.name} city chat</Text>
              <Text style={s.hint}>So Ijaw people nearby hear about it.</Text>
            </View>
            <Switch
              value={share}
              onValueChange={setShare}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.background}
              accessibilityLabel={`Post in the ${metro!.name} city chat`}
            />
          </View>
        ) : null}

        <Button title={submitLabel} onPress={submit} busy={saving || uploading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  coverEmpty: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, gap: spacing.sm },
  coverText: { color: colors.muted, fontSize: 15, fontWeight: '600' },
  coverBadge: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    backgroundColor: 'rgba(46, 43, 26, 0.75)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  coverBadgeText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  removeCover: { alignSelf: 'flex-start', marginBottom: spacing.md },
  inlineAction: { alignSelf: 'flex-start', marginTop: -spacing.sm, marginBottom: spacing.md, paddingVertical: 4 },
  link: { color: colors.sky, fontWeight: '600', fontSize: 14 },
  shareRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  hint: { color: colors.muted, fontSize: 13 },
});
