import { useLocalSearchParams } from 'expo-router';

import { OrderStatus } from '@/features/product/OrderStatus';

export default function CheckoutScreen() {
  const { order_id, cart_order_id } = useLocalSearchParams<{ order_id?: string; cart_order_id?: string }>();
  return <OrderStatus orderId={order_id ? Number(order_id) : undefined} cartOrderId={cart_order_id ? Number(cart_order_id) : undefined} />;
}
