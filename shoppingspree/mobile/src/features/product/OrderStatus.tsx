import { router } from 'expo-router';
import { ArrowRight, CircleCheck, CircleX, Clock } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, SCREEN } from '@/constants/theme';
import { api, type CartOrder, type Order } from '@/lib/api';
import { formatPrice } from '@/lib/format';

const PENDING: Order['status'][] = ['open', 'pending', 'authorized'];

/** Shown when the Mollie payment page hands the user back to the app. */
export function OrderStatus({ orderId, cartOrderId }: { orderId?: number; cartOrderId?: number }) {
  const [order, setOrder] = useState<Pick<Order, 'amount' | 'currency' | 'status'> | null>(null);

  useEffect(() => {
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const o: Order | CartOrder | null = await (cartOrderId
        ? api.cartOrder(cartOrderId)
        : orderId
          ? api.order(orderId)
          : Promise.resolve(null)).catch(() => null);
      setOrder(o);
      // Mollie can take a few seconds to confirm; no webhook on a local network.
      if (o && PENDING.includes(o.status) && ++tries < 5) timer = setTimeout(poll, 2000);
    };
    poll();
    return () => clearTimeout(timer);
  }, [cartOrderId, orderId]);

  if (!order) return <ActivityIndicator style={styles.screen} color={COLORS.accent} />;

  const paid = order.status === 'paid';
  const pending = PENDING.includes(order.status);
  const StatusIcon = paid ? CircleCheck : pending ? Clock : CircleX;
  const statusColor = paid ? COLORS.like : pending ? COLORS.textMuted : COLORS.dislike;
  const message = paid ? STRINGS.orderPaid : pending ? STRINGS.orderPending : STRINGS.orderFailed;

  return (
    <View style={[styles.screen, styles.center]}>
      <StatusIcon size={64} color={statusColor} strokeWidth={1.8} />
      <Text style={[styles.title, { color: paid ? COLORS.like : COLORS.text }]}>{message}</Text>
      <Text style={styles.amount}>{formatPrice(order.amount, order.currency)}</Text>
      <Pressable style={styles.button} onPress={() => router.dismissTo('/')} accessibilityRole="button">
        <Text style={styles.buttonText}>{STRINGS.orderBack}</Text>
        <ArrowRight size={18} color={COLORS.onButton} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  center: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  title: { fontSize: 24, fontFamily: FONTS.extrabold, textAlign: 'center' },
  amount: { fontSize: 18, fontFamily: FONTS.regular, color: COLORS.textMuted },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    ...BUTTON,
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  buttonText: { color: COLORS.onButton, fontFamily: FONTS.extrabold, fontSize: 16 },
});
