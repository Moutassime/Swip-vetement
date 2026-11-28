import { useLocalSearchParams } from 'expo-router';

import { OrderStatus } from '@/features/product/OrderStatus';

export default function CheckoutScreen() {
  const { order_id } = useLocalSearchParams<{ order_id: string }>();
  return <OrderStatus orderId={Number(order_id)} />;
}
