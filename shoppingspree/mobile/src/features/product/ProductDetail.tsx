import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { BadgePercent, ExternalLink, Repeat2, Share2, Shirt, ShoppingBag } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductTile } from '@/components/ProductTile';
import { RepostBurst } from '@/components/RepostBurst';
import { useRepost } from '@/components/useRepost';

import { STRINGS } from '@/constants/strings';
import { COLORS, FONTS, RADIUS, RAIL_BUTTON } from '@/constants/theme';
import { api, mediaUrl, type Product } from '@/lib/api';
import { formatPrice, tagLabel } from '@/lib/format';

export function ProductDetail({ id }: { id: number }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);
  const [look, setLook] = useState<Product[]>([]);
  const insets = useSafeAreaInsets();
  const { repost, burst } = useRepost(product?.id);

  useEffect(() => {
    api.product(id).then(setProduct, () => undefined);
    api.completeLook(id).then(setLook, () => setLook([]));
  }, [id]);

  if (!product) return <ActivityIndicator style={styles.loader} color={COLORS.accent} />;

  const addToCart = async () => {
    setAdding(true);
    try {
      await api.addCartItem(product.id);
      Alert.alert('Ajouté au panier', product.title, [
        { text: 'Continuer mes achats', style: 'cancel' },
        { text: 'Voir le panier', onPress: () => router.navigate('/(tabs)/cart') },
      ]);
    } catch (e) {
      Alert.alert('Ajout impossible', e instanceof Error ? e.message : undefined);
    } finally {
      setAdding(false);
    }
  };
  const seeAtMerchant = async () => WebBrowser.openBrowserAsync(await api.outUrl(product.id));
  const share = () =>
    Alert.alert('Partager', product.title, [
      { text: 'Envoyer à un ami', onPress: () => router.push(`/send/${product.id}`) },
      {
        text: 'Partager ailleurs',
        onPress: () =>
          Share.share({
            message: `${product.brand} · ${product.title} · ${formatPrice(product.price, product.currency)}, trouvé sur Shopping Spree`,
          }),
      },
      { text: 'Annuler', style: 'cancel' },
    ]);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Image
            source={mediaUrl(product.image_url)}
            style={styles.image}
            contentFit="cover"
            contentPosition="top"
            cachePolicy="memory-disk"
            accessibilityLabel={product.title}
          />
          <RepostBurst count={burst} />
        </View>
        <Pressable
          style={({ pressed }) => [styles.share, pressed && styles.pressed]}
          onPress={share}
          accessibilityRole="button"
          accessibilityLabel="Partager cet article">
          <Share2 size={20} color={COLORS.text} strokeWidth={2.2} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.share, styles.repost, pressed && styles.pressed]}
          onPress={repost}
          accessibilityRole="button"
          accessibilityLabel="Republier cet article">
          <Repeat2 size={20} color={COLORS.text} strokeWidth={2.2} />
        </Pressable>
        {/* White sheet rising over the photo. */}
        <View style={styles.sheet}>
          <View style={styles.handle} />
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
        {look.length > 0 && (
          <View style={styles.look}>
            <View style={styles.lookHeader}>
              <Shirt size={18} color={COLORS.onSheet} strokeWidth={2.2} />
              <Text style={styles.lookTitle}>{STRINGS.completeLook}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.lookRow}>
              {look.map((p) => (
                <ProductTile key={p.id} product={p} onSheet />
              ))}
            </ScrollView>
          </View>
        )}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          style={({ pressed }) => [styles.buy, pressed && styles.pressed]}
          onPress={addToCart}
          disabled={adding}
          accessibilityRole="button">
          {adding ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <ShoppingBag size={20} color={COLORS.sheet} strokeWidth={2.2} />
              <Text style={styles.buyText}>{STRINGS.addToCart}</Text>
            </>
          )}
        </Pressable>
        <Pressable style={styles.merchant} onPress={seeAtMerchant} accessibilityRole="link">
          <Text style={styles.merchantText}>{STRINGS.seeAtMerchant}</Text>
          <ExternalLink size={14} color={COLORS.onSheet} strokeWidth={2.2} />
        </Pressable>
        <View style={styles.noticeRow}>
          <BadgePercent size={13} color={COLORS.onSheetMuted} strokeWidth={2} />
          <Text style={styles.notice}>{STRINGS.affiliateNotice}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  share: { ...RAIL_BUTTON, position: 'absolute', top: 14, left: 14 },
  repost: { left: 14 + RAIL_BUTTON.width + 10 },
  loader: { flex: 1 },
  screen: { flex: 1, backgroundColor: COLORS.sheet },
  content: { flexGrow: 1 },
  image: { width: '100%', aspectRatio: 3 / 4, backgroundColor: '#FFFFFF' },
  sheet: {
    flexGrow: 1,
    marginTop: -RADIUS.card,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 4,
    borderTopLeftRadius: RADIUS.card,
    borderTopRightRadius: RADIUS.card,
    backgroundColor: COLORS.sheet,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 12,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#C9C9C9', marginBottom: 14 },
  brand: {
    paddingHorizontal: 20,
    fontSize: 13,
    fontFamily: FONTS.bold,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: COLORS.onSheetMuted,
  },
  title: {
    paddingHorizontal: 20,
    fontSize: 25,
    lineHeight: 29,
    fontFamily: FONTS.bold,
    color: COLORS.onSheet,
    letterSpacing: -0.5,
  },
  price: { paddingHorizontal: 20, fontSize: 26, fontFamily: FONTS.extrabold, color: COLORS.onSheet, marginTop: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, paddingHorizontal: 20 },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.sheetChip,
    color: COLORS.onSheet,
    fontSize: 13,
    fontFamily: FONTS.medium,
    overflow: 'hidden',
  },
  look: { marginTop: 24, gap: 12 },
  lookHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 },
  lookTitle: { fontSize: 18, fontFamily: FONTS.extrabold, color: COLORS.onSheet },
  lookRow: { gap: 12, paddingHorizontal: 20, paddingBottom: 6 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 10,
    backgroundColor: COLORS.sheet,
    borderTopWidth: 1,
    borderTopColor: COLORS.sheetChip,
  },
  buy: {
    flexDirection: 'row',
    gap: 10,
    height: 56,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.onSheet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  buyText: { color: COLORS.sheet, fontSize: 18, fontFamily: FONTS.bold },
  merchant: { flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  merchantText: { fontSize: 15, fontFamily: FONTS.bold, color: COLORS.onSheet },
  noticeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  notice: { fontSize: 12, fontFamily: FONTS.regular, color: COLORS.onSheetMuted },
});
