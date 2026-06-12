import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/useAuthStore';

/** Entry — routes to auth, onboarding, or the app based on session state. */
export default function Index() {
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);

  if (!session) return <Redirect href="/auth" />;
  if (user && !user.onboarding_complete) return <Redirect href="/onboarding" />;
  return <Redirect href="/(tabs)/home" />;
}
