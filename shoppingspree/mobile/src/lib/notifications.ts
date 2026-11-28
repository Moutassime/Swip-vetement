import * as Notifications from 'expo-notifications';

import { STRINGS } from '@/constants/strings';

import type { Like } from './api';
import { formatPrice } from './format';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Local notification for price drops (works in Expo Go; remote push needs a dev build). */
export async function notifyPriceDrops(drops: Like[]): Promise<void> {
  if (drops.length === 0) return;
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return;
  const first = drops[0];
  await Notifications.scheduleNotificationAsync({
    content: {
      title: STRINGS.priceDropTitle(drops.length),
      body: STRINGS.priceDropBody(first.brand, formatPrice(first.price, first.currency)),
    },
    trigger: null,
  });
}
