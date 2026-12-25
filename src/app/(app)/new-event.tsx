import { router } from 'expo-router';

import { EventForm } from '@/components/EventForm';
import { createEvent, shareEventToCity } from '@/lib/events';
import { useAuth } from '@/providers/AuthProvider';

export default function NewEvent() {
  const { session, profile } = useAuth();
  if (!session) return null;

  return (
    <EventForm
      userId={session.user.id}
      defaultMetroId={profile?.metro_id ?? null}
      submitLabel="Create event"
      onSubmit={async (input, shareToCity) => {
        const id = await createEvent(session.user.id, input);
        // The event exists either way; a failed chat post shouldn't block it.
        if (shareToCity) await shareEventToCity(id).catch(() => false);
        router.dismiss();
        router.push({ pathname: '/event/[id]', params: { id } });
      }}
    />
  );
}
