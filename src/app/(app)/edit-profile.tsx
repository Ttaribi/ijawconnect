import { router } from 'expo-router';

import { ProfileForm } from '@/components/ProfileForm';
import { useAuth } from '@/providers/AuthProvider';

export default function EditProfile() {
  const { session, profile, refreshProfile } = useAuth();
  if (!session) return null;

  return (
    <ProfileForm
      userId={session.user.id}
      initial={profile}
      submitLabel="Save changes"
      onSaved={async () => {
        await refreshProfile();
        router.back();
      }}
    />
  );
}
