import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { EventForm } from '@/components/EventForm';
import { Text } from '@/components/Text';
import { fetchEvent, updateEvent, type EventDetail } from '@/lib/events';
import { colors, spacing } from '@/lib/theme';
import { useAuth } from '@/providers/AuthProvider';

export default function EditEvent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [event, setEvent] = useState<EventDetail | null | undefined>(undefined);

  useEffect(() => {
    fetchEvent(id)
      .then(setEvent)
      .catch(() => setEvent(null));
  }, [id]);

  if (!session) return null;
  if (event === undefined) return <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />;
  if (!event || event.organizer_id !== session.user.id) {
    return (
      <Text style={{ color: colors.muted, padding: spacing.lg }}>Only the host can edit this event.</Text>
    );
  }

  return (
    <EventForm
      userId={session.user.id}
      defaultMetroId={event.metro_id}
      initial={event}
      submitLabel="Save changes"
      onSubmit={async (input) => {
        await updateEvent(event.id, input);
        router.back();
      }}
    />
  );
}
