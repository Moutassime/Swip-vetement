import { useLocalSearchParams } from 'expo-router';

import { ProfileView } from '@/features/social/ProfileView';

export default function PersonScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  return <ProfileView username={username} />;
}
