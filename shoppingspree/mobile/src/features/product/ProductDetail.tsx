import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { BadgePercent, ExternalLink, Send, Shirt, ShoppingBag } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductTile } from '@/components/ProductTile';

import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, RADIUS, SCREEN } from '@/constants/theme';
import { api, type Product } from '@/lib/api';
import { formatPrice, tagLabel } from '@/lib/format';

export function ProductDetail({ id }: { id: number }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [paying, setPaying] = useState(false);
  const [look, setLook] = useState<Product[]>([]);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    api.product(id).then(setProduct, () => undefined);
    api.completeLook(id).then(setLook, () => setLook([]));
  }, [id]);

  if (!product) return <ActivityIndicator style={styles.loader} color={COLORS.accent} />;

  const buy = async () => {
    setPaying(true);
    try {
      const returnUrl = Linking.createURL('checkout');
      const { order_id, checkout_url } = await api.checkout(product.id, returnUrl);
      const result = await WebBrowser.openAuthSessionAsync(checkout_url, returnUrl);
      if (result.type === 'success') {
        router.push({ pathname: '/checkout', params: { order_id: String(order_id) } });
      }
    } catch (e) {
      Alert.alert(STRINGS.paymentError, e instanceof Error ? e.message : undefined);
    } finally {
      setPaying(false);
    }
  };
  const seeAtMerchant = async () => WebBrowser.openBrowserAsync(await api.outUrl(product.id));

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          source={product.image_url}
          style={styles.image}
          contentFit="cover"
          contentPosition="top"
          cachePolicy="memory-disk"
          accessibilityLabel={product.title}
        />
        <View style={styles.body}>
          <Text style={styles.brand}>{product.brand}</Text>
          <Text style={styles.title}>{product.title}</Text>
          <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
          <View style={styles.tags}>
            {product.tags.map((tag) => (
              <Text key={tag} style={styles.tag}>
                {tagLabel(tag)}
              </Text>
            ))}
          </View>
        </View>
        {look.length > 0 && (
          <View style={styles.look}>
            <View style={styles.lookHeader}>
              <Shirt size={18} color={COLORS.text} strokeWidth={2.2} />
              <Text style={styles.lookTitle}>{STRINGS.completeLook}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.lookRow}>
              {look.map((p) => (
                <ProductTile key={p.id} product={p} />
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [styles.buy, pressed && styles.pressed]}
            onPress={buy}
            disabled={paying}
            accessibilityRole="button">
            {paying ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <ShoppingBag size={20} color={COLORS.onButton} strokeWidth={2.2} />
                <Text style={styles.buyText}>{STRINGS.buy}</Text>
              </>
            )}
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.sendRef, pressed && styles.pressed]}
            onPress={() => router.push({ pathname: '/(tabs)/chat', params: { productId: String(product.id) } })}
            accessibilityRole="button"
            accessibilityLabel="Envoyer la référence à un ami">
            <Send size={22} color={COLORS.ink} strokeWidth={2.4} />
          </Pressable>
        </View>
        <Pressable style={styles.merchant} onPress={seeAtMerchant} accessibilityRole="link">
          <Text style={styles.merchantText}>{STRINGS.seeAtMerchant}</Text>
          <ExternalLink size={14} color={COLORS.text} strokeWidth={2.2} />
        </Pressable>
        <View style={styles.noticeRow}>
          <BadgePercent size={13} color={COLORS.textMuted} strokeWidth={2} />
          <Text style={styles.notice}>{STRINGS.affiliateNotice}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  screen: SCREEN,
  content: { paddingBottom: 24 },
  image: { width: '100%', aspectRatio: 3 / 4, backgroundColor: '#EDEDED' },
  body: { paddingHorizontal: 20, paddingTop: 18, gap: 6 },
  brand: {
    fontSize: 13,
    fontFamily: FONTS.extrabold,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: COLORS.accent,
  },
  title: { fontSize: 24, fontFamily: FONTS.extrabold, color: COLORS.text, letterSpacing: -0.4 },
  price: { fontSize: 22, fontFamily: FONTS.bold, color: COLORS.text, marginTop: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    color: COLORS.text,
    fontSize: 13, fontFamily: FONTS.regular,
    overflow: 'hidden',
  },
  look: { marginTop: 24, gap: 12 },
  lookHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 },
  lookTitle: { fontSize: 18, fontFamily: FONTS.extrabold, color: COLORS.text },
  lookRow: { gap: 12, paddingHorizontal: 20, paddingBottom: 6 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  actions: { flexDirection: 'row', gap: 10 },
  sendRef: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  buy: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    ...BUTTON,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  buyText: { color: COLORS.onButton, fontSize: 17, fontFamily: FONTS.extrabold },
  merchant: { flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' },
  merchantText: { fontSize: 14, fontFamily: FONTS.semibold, color: COLORS.text },
  noticeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  notice: { fontSize: 12, fontFamily: FONTS.regular, color: COLORS.textMuted },
});
