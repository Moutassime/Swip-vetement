import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { FONTS, RADIUS, SCRIM } from '@/constants/theme';
import type { Product } from '@/lib/api';
import { formatPrice, tagLabel } from '@/lib/format';
import { mediaUrl } from '@/lib/api';

/** Photo-first card: full-bleed image, product info over a bottom gradient. */
export function ProductCardContent({ product }: { product: Product }) {
  return (
    <View style={styles.card}>
      <Image
        source={mediaUrl(product.image_url)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="top"
        transition={200}
        cachePolicy="memory-disk"
        accessibilityLabel={product.title}
      />
      <View style={styles.overlay}>
        {product.reasons && product.reasons.length > 0 && (
          <Text style={styles.why} numberOfLines={1}>
            Pourquoi cet article ?  {product.reasons.map(tagLabel).join(' · ')}
          </Text>
        )}
        <Text style={styles.brand} numberOfLines={1}>
          {product.brand}
        </Text>
        <Text style={styles.title} numberOfLines={2}>
          {product.title}
        </Text>
        <View style={styles.row}>
          <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
          <Text style={styles.category}>{product.sub_category}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: RADIUS.card,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingLeft: 18,
    // Room for the action rail on the right.
    paddingRight: 84,
    paddingTop: 130,
    paddingBottom: 20,
    gap: 4,
    experimental_backgroundImage: SCRIM,
  },
  why: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontFamily: FONTS.semibold, marginBottom: 5 },
  brand: {
    fontSize: 13,
    fontFamily: FONTS.bold,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.85)',
  },
  title: { fontSize: 23, lineHeight: 27, fontFamily: FONTS.bold, color: '#FFFFFF', letterSpacing: -0.4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  price: { fontSize: 24, fontFamily: FONTS.extrabold, color: '#FFFFFF' },
  category: {
    fontSize: 12,
    fontFamily: FONTS.semibold,
    color: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
});
