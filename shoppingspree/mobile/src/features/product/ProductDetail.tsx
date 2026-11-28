import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';
import { api, type Product } from '@/lib/api';
import { formatPrice, tagLabel } from '@/lib/format';

export function ProductDetail({ id }: { id: number }) {
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    api.product(id).then(setProduct, () => undefined);
  }, [id]);

  if (!product) return <ActivityIndicator style={styles.loader} color={COLORS.accent} />;

  const buy = async () => WebBrowser.openBrowserAsync(await api.outUrl(product.id));

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          source={product.image_url}
          style={styles.image}
          contentFit="contain"
          accessibilityLabel={product.title}
        />
        <Text style={styles.brand}>{product.brand.toUpperCase()}</Text>
        <Text style={styles.title}>{product.title}</Text>
        <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
        <View style={styles.tags}>
          {product.tags.map((tag) => (
            <Text key={tag} style={styles.tag}>
              {tagLabel(tag)}
            </Text>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Pressable style={styles.buy} onPress={buy} accessibilityRole="link">
          <Text style={styles.buyText}>{STRINGS.buy}</Text>
        </Pressable>
        <Text style={styles.notice}>{STRINGS.affiliateNotice}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, gap: 6 },
  image: { width: '100%', aspectRatio: 0.85, borderRadius: 20, backgroundColor: '#FFFFFF' },
  brand: { marginTop: 12, fontSize: 13, fontWeight: '700', letterSpacing: 1.5, color: COLORS.accent },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  price: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  footer: { padding: 20, paddingBottom: 36, gap: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  buy: { backgroundColor: COLORS.accent, borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
  buyText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  notice: { textAlign: 'center', fontSize: 12, color: COLORS.textSecondary },
});
