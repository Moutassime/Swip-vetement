import { Image } from 'expo-image';
import { Sparkles } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS, RADIUS } from '@/constants/theme';
import type { Product } from '@/lib/api';
import { formatPrice, tagLabel } from '@/lib/format';

/** Full-bleed photo card: the garment fills the card, info sits on a dark bottom gradient. */
export function ProductCardContent({ product }: { product: Product }) {
  const tags = (product.tags ?? []).slice(0, 2);
  return (
    <View style={styles.card}>
      <Image
        source={product.image_url}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="top"
        transition={200}
        cachePolicy="memory-disk"
        accessibilityLabel={product.title}
      />
      {typeof product.compatibility === 'number' && (
        <View style={styles.match}>
          <Sparkles size={13} color={COLORS.accent} strokeWidth={2.4} />
          <Text style={styles.matchText}>{product.compatibility} % ton style</Text>
        </View>
      )}
      <View style={styles.overlay}>
        <Text style={styles.brand} numberOfLines={1}>
          {product.brand}
        </Text>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={2}>
            {product.title}
          </Text>
          <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
        </View>
        {tags.length > 0 && (
          <View style={styles.tags}>
            {tags.map((tag) => (
              <Text key={tag} style={styles.tag}>
                {tagLabel(tag)}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: RADIUS.card,
    backgroundColor: '#F4F1F7',
    overflow: 'hidden',
  },
  match: {
    position: 'absolute',
    top: 14,
    left: 14,
    zIndex: 2,
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(20,10,31,0.78)',
  },
  matchText: { color: COLORS.text, fontSize: 12, fontFamily: FONTS.semibold },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 120,
    paddingBottom: 18,
    gap: 4,
    experimental_backgroundImage:
      'linear-gradient(to bottom, rgba(20,10,31,0) 0%, rgba(20,10,31,0.7) 45%, rgba(20,10,31,0.97) 100%)',
  },
  brand: {
    fontSize: 11,
    fontFamily: FONTS.bold,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: COLORS.pink,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { flex: 1, fontSize: 19, fontFamily: FONTS.bold, color: COLORS.text, letterSpacing: -0.3 },
  price: { fontSize: 20, fontFamily: FONTS.extrabold, color: COLORS.accent },
  tags: { flexDirection: 'row', gap: 6, marginTop: 6 },
  tag: {
    fontSize: 12,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
});
