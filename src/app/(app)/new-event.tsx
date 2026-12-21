import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { DateTimeField } from '@/components/DateTimeField';
import { Button, ChipPicker, Field } from '@/components/ui';
import { createEvent } from '@/lib/events';
import { fetchMetros } from '@/lib/profiles';
import { colors, spacing } from '@/lib/theme';
import type { Metro } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';

/** Next Saturday at 7 PM, a sensible default for a hangout. */
function defaultStart(): Date {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(19, 0, 0, 0);
  return d;
}

export default function NewEvent() {
  const { session, profile } = useAuth();
  const [metros, setMetros] = useState<Metro[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [metroId, setMetroId] = useState<string | null>(profile?.metro_id ?? null);
  const [startsAt, setStartsAt] = useState(defaultStart);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMetros().then(setMetros).catch(() => setMetros([]));
  }, []);

  async function submit() {
    if (!session) return;
    if (title.trim().length < 3) return Alert.alert('Add a title', 'Give your event a name of at least 3 characters.');
    if (venue.trim().length < 2) return Alert.alert('Add a place', 'Where is it happening?');
    if (!metroId) return Alert.alert('Pick a city', 'Choose which city the event is in.');
    if (startsAt.getTime() < Date.now()) return Alert.alert('Check the date', 'The event needs to be in the future.');

    setSaving(true);
    try {
      const id = await createEvent({
        organizer_id: session.user.id,
        metro_id: metroId,
        title: title.trim(),
        description: description.trim() || null,
        venue: venue.trim(),
        starts_at: startsAt.toISOString(),
      });
      router.dismiss();
      router.push({ pathname: '/event/[id]', params: { id } });
    } catch (e: any) {
      Alert.alert('Could not create the event', e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Okrika Day hangout" maxLength={100} />
        <DateTimeField label="When" value={startsAt} onChange={setStartsAt} />
        <Field label="Where" value={venue} onChangeText={setVenue} placeholder="Venue name and address" maxLength={200} />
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
          style={[{ minHeight: 100, textAlignVertical: 'top' }]}
        />
        <Button title="Create event" onPress={submit} busy={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
