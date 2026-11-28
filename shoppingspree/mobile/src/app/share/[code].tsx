import { useLocalSearchParams } from 'expo-router';

import { ShareVotes } from '@/features/share/ShareVotes';

export default function ShareScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <ShareVotes code={code} />;
}
