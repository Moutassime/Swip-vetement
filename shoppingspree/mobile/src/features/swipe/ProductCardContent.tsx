import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '@/constants/theme';
import type { Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';

export function ProductCardContent({ product }: { product: Product }) {
  return (
    <View style={styles.card}>
      <Image
        source={product.image_url}
        style={styles.image}
        contentFit="contain"
        transition={150}
        accessibilityLabel={product.title}
      />
      <View style={styles.info}>
        <Text style={styles.brand} numberOfLines={1}>
          {product.brand.toUpperCase()}
        </Text>
        <Text style={styles.title} numberOfLines={2}>
          {product.title}
        </Text>
        <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: COLORS.card,
    overflow: 'hidden',
    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
  },
  image: { flex: 1, backgroundColor: '#FFFFFF' },
  info: { padding: 18, gap: 4, borderTopWidth: 1, borderTopColor: COLORS.border },
  brand: { fontSize: 13, fontWeight: '700', letterSpacing: 1.5, color: COLORS.accent },
  title: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  price: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginTop: 4 },
});
