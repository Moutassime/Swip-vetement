import { Image } from 'expo-image';
import { Sparkles } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Glass } from '@/components/Glass';
import { COLORS, FONTS, RADIUS } from '@/constants/theme';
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
      {typeof product.compatibility === 'number' && (
        <Glass style={styles.match}>
          <Sparkles size={14} color={COLORS.accent} strokeWidth={2.2} />
          <Text style={styles.matchText}>{product.compatibility} % ton style</Text>
        </Glass>
      )}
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
    backgroundColor: '#EDEDED',
    overflow: 'hidden',
  },
  match: {
    position: 'absolute',
    top: 16,
    left: 16,
    zIndex: 2,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
  },
  matchText: { color: COLORS.ink, fontSize: 13, fontFamily: FONTS.bold },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 22,
    paddingTop: 110,
    paddingBottom: 22,
    gap: 4,
    experimental_backgroundImage:
      'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 40%, rgba(0,0,0,0.88) 100%)',
  },
  why: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontFamily: FONTS.semibold, marginBottom: 5 },
  brand: {
    fontSize: 13,
    fontFamily: FONTS.bold,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.85)',
  },
  title: { fontSize: 22, fontFamily: FONTS.bold, color: '#FFFFFF', letterSpacing: -0.3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  price: { fontSize: 20, fontFamily: FONTS.extrabold, color: '#FFFFFF' },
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
