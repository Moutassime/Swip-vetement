import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { social } from '@/lib/social';

/** "Repost" button: shares the piece with your followers. `burst` feeds <RepostBurst />. */
export function useRepost(productId: number | undefined) {
  const [burst, setBurst] = useState(0);
  const repost = useCallback(() => {
    if (productId === undefined) return;
    setBurst((n) => n + 1);
    social.repost(productId).catch(() => Alert.alert('Couldn’t repost', 'Check your connection.'));
  }, [productId]);
  return { repost, burst };
}
