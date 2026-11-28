import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';
import { api, type Order } from '@/lib/api';
import { formatPrice } from '@/lib/format';

const PENDING: Order['status'][] = ['open', 'pending', 'authorized'];

/** Shown when the Mollie payment page hands the user back to the app. */
export function OrderStatus({ orderId }: { orderId: number }) {
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const o = await api.order(orderId).catch(() => null);
      setOrder(o);
      // Mollie can take a few seconds to confirm; no webhook on a local network.
      if (o && PENDING.includes(o.status) && ++tries < 5) timer = setTimeout(poll, 2000);
    };
    poll();
    return () => clearTimeout(timer);
  }, [orderId]);

  if (!order) return <ActivityIndicator style={styles.screen} color={COLORS.accent} />;

  const paid = order.status === 'paid';
  const message = paid
    ? STRINGS.orderPaid
    : PENDING.includes(order.status)
      ? STRINGS.orderPending
      : STRINGS.orderFailed;

  return (
    <View style={[styles.screen, styles.center]}>
      <Ionicons
        name={paid ? 'checkmark-circle' : PENDING.includes(order.status) ? 'time-outline' : 'close-circle'}
        size={64}
        color={paid ? COLORS.like : PENDING.includes(order.status) ? COLORS.textMuted : COLORS.dislike}
      />
      <Text style={[styles.title, { color: paid ? COLORS.like : COLORS.text }]}>{message}</Text>
      <Text style={styles.amount}>{formatPrice(order.amount, order.currency)}</Text>
      <Pressable style={styles.button} onPress={() => router.dismissTo('/')} accessibilityRole="button">
        <Text style={styles.buttonText}>{STRINGS.orderBack}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  amount: { fontSize: 18, color: COLORS.textMuted },
  button: {
    marginTop: 16,
    backgroundColor: COLORS.text,
    borderRadius: 999,
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  buttonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
});
