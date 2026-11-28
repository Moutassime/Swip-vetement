import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS } from '@/constants/theme';
import type { Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { mediaUrl } from '@/lib/api';

/** Small product card for horizontal rows (stylist answers, complete the look). `onSheet`: laid on the white product sheet. */
export function ProductTile({ product, onSheet = false }: { product: Product; onSheet?: boolean }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      onPress={() => router.push(`/product/${product.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${product.brand} ${product.title}`}>
      <Image
        source={mediaUrl(product.image_url)}
        style={styles.image}
        contentFit="cover"
        contentPosition="top"
        cachePolicy="memory-disk"
      />
      <View style={styles.info}>
        <Text style={[styles.brand, onSheet && styles.onSheet]} numberOfLines={1}>
          {product.brand}
        </Text>
        <Text style={[styles.type, onSheet && styles.onSheetMuted]} numberOfLines={1}>
          {product.sub_category}
        </Text>
        <Text style={[styles.price, onSheet && styles.onSheet]}>{formatPrice(product.price, product.currency)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 140,
    backgroundColor: 'transparent',
    borderRadius: 12,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.85 },
  image: { width: '100%', aspectRatio: 3 / 4, backgroundColor: '#EDEDED' },
  info: { padding: 10, gap: 1 },
  brand: { fontSize: 11, fontFamily: FONTS.extrabold, letterSpacing: 1, textTransform: 'uppercase', color: COLORS.text },
  type: { fontSize: 12, fontFamily: FONTS.regular, color: COLORS.textMuted },
  price: { fontSize: 14, fontFamily: FONTS.bold, color: COLORS.text, marginTop: 3 },
  onSheet: { color: COLORS.onSheet },
  onSheetMuted: { color: COLORS.onSheetMuted },
});
