import { useLocalSearchParams } from 'expo-router';

import { ProductDetail } from '@/features/product/ProductDetail';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProductDetail id={Number(id)} />;
}
