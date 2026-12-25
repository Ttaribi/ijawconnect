import { ProfileForm } from '@/components/ProfileForm';
import { useAuth } from '@/providers/AuthProvider';

export default function Onboarding() {
  const { session, refreshProfile } = useAuth();
  if (!session) return null;

  // Once the profile exists, the auth gate sends the person into the app.
  return (
    <ProfileForm userId={session.user.id} initial={null} submitLabel="Join IjawConnect" onSaved={refreshProfile} />
  );
}
