import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { social } from '@/lib/social';

import { useDoubleTap } from './useDoubleTap';

/** Double tap on a photo reposts the piece to your followers. `burst` feeds <RepostBurst />. */
export function useRepost(productId: number | undefined, onSingle?: () => void) {
  const [burst, setBurst] = useState(0);
  const repost = useCallback(() => {
    if (productId === undefined) return;
    setBurst((n) => n + 1);
    social.repost(productId).catch(() => Alert.alert('Republication impossible', 'Vérifie ta connexion.'));
  }, [productId]);
  return { tap: useDoubleTap(repost, onSingle), burst };
}
