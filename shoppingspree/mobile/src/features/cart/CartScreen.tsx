import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS } from '@/constants/theme';
import { api, mediaUrl, type Cart } from '@/lib/api';
import { formatPrice } from '@/lib/format';

export function CartScreen() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setCart(await api.cart());
    } catch (e) {
      setCart({ items: [], item_count: 0, subtotal: 0, currency: 'EUR' });
      Alert.alert('Panier indisponible', e instanceof Error ? e.message : 'Réessaie dans un instant.');
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const changeQuantity = async (productId: number, quantity: number) => {
    setBusy(true);
    try {
      if (quantity < 1) {
        await api.removeCartItem(productId);
        await load();
      } else {
        setCart(await api.setCartQuantity(productId, quantity));
      }
    } catch (e) {
      Alert.alert('Panier non modifié', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const checkout = async () => {
    if (!cart?.item_count) return;
    setBusy(true);
    try {
      const returnUrl = Linking.createURL('checkout');
      const { cart_order_id, checkout_url } = await api.checkoutCart(returnUrl);
      const result = await WebBrowser.openAuthSessionAsync(checkout_url, returnUrl);
      if (result.type === 'success') {
        router.push({ pathname: '/checkout', params: { cart_order_id: String(cart_order_id) } });
      }
    } catch (e) {
      Alert.alert('Paiement indisponible', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const empty = !cart?.items.length;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable onPress={() => router.navigate('/(tabs)/shop')} style={styles.back} accessibilityLabel="Retour à la boutique">
          <ArrowLeft size={20} color={COLORS.onSheet} strokeWidth={1.8} />
        </Pressable>
        <View style={styles.headingBlock}>
          <Text style={styles.kicker}>SHOPPINGSPREE</Text>
          <Text style={styles.title}>VOTRE PANIER</Text>
        </View>
        <Text style={styles.count}>{cart?.item_count ?? '—'}</Text>
      </View>

      {cart === null ? (
        <View style={styles.loading}><ActivityIndicator color={COLORS.onSheet} /></View>
      ) : empty ? (
        <View style={styles.empty}>
          <ShoppingBag size={30} color={COLORS.onSheetMuted} strokeWidth={1.3} />
          <Text style={styles.emptyTitle}>Il est encore vide.</Text>
          <Text style={styles.emptyText}>Les pièces que tu ajoutes à ton panier apparaîtront ici.</Text>
          <Pressable onPress={() => router.navigate('/(tabs)/shop')} style={styles.continueButton}>
            <Text style={styles.continueText}>DÉCOUVRIR LA BOUTIQUE</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <FlatList
            data={cart.items}
            keyExtractor={(line) => String(line.product.id)}
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            renderItem={({ item }) => (
              <View style={styles.line}>
                <Pressable onPress={() => router.push(`/product/${item.product.id}`)}>
                  <Image source={mediaUrl(item.product.image_url)} style={styles.image} contentFit="cover" contentPosition="top" />
                </Pressable>
                <View style={styles.details}>
                  <Text style={styles.brand}>{item.product.brand}</Text>
                  <Text style={styles.productTitle} numberOfLines={2}>{item.product.title}</Text>
                  <Text style={styles.price}>{formatPrice(item.product.price, item.product.currency)}</Text>
                  <View style={styles.lineBottom}>
                    <View style={styles.quantity}>
                      <Pressable onPress={() => changeQuantity(item.product.id, item.quantity - 1)} style={styles.quantityButton} accessibilityLabel="Enlever un article">
                        {item.quantity === 1 ? <Trash2 size={13} color={COLORS.onSheet} /> : <Minus size={13} color={COLORS.onSheet} />}
                      </Pressable>
                      <Text style={styles.quantityValue}>{item.quantity}</Text>
                      <Pressable onPress={() => changeQuantity(item.product.id, item.quantity + 1)} style={styles.quantityButton} accessibilityLabel="Ajouter un article">
                        <Plus size={13} color={COLORS.onSheet} />
                      </Pressable>
                    </View>
                    <Text style={styles.lineTotal}>{formatPrice(item.line_total, item.product.currency)}</Text>
                  </View>
                </View>
              </View>
            )}
            showsVerticalScrollIndicator={false}
          />
          <View style={styles.summary}>
            <View style={styles.subtotalRow}>
              <Text style={styles.subtotalLabel}>SOUS-TOTAL</Text>
              <Text style={styles.subtotal}>{formatPrice(cart.subtotal, cart.currency)}</Text>
            </View>
            <Text style={styles.shipping}>Prix indicatifs. Livraison non calculée dans cette démo.</Text>
            <Pressable onPress={checkout} disabled={busy} style={({ pressed }) => [styles.checkout, pressed && styles.pressed, busy && styles.disabled]}>
              {busy ? <ActivityIndicator color={COLORS.sheet} /> : <Text style={styles.checkoutText}>PASSER À LA CAISSE</Text>}
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.sheet },
  header: { minHeight: 86, paddingHorizontal: 19, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#E6E6E6' },
  back: { width: 36, height: 44, justifyContent: 'center' },
  headingBlock: { flex: 1, gap: 3 },
  kicker: { color: COLORS.onSheetMuted, fontFamily: FONTS.medium, fontSize: 9, letterSpacing: 1.5 },
  title: { color: COLORS.onSheet, fontFamily: FONTS.bold, fontSize: 15, letterSpacing: 1.8 },
  count: { color: COLORS.onSheetMuted, fontSize: 12, fontFamily: FONTS.medium },
  list: { paddingHorizontal: 18, paddingBottom: 20 },
  separator: { height: 1, backgroundColor: '#E8E8E8', marginVertical: 16 },
  line: { flexDirection: 'row', gap: 14 },
  image: { width: 104, height: 138, backgroundColor: '#F0F0F0' },
  details: { flex: 1, justifyContent: 'space-between', paddingVertical: 2 },
  brand: { color: COLORS.onSheet, fontSize: 10, fontFamily: FONTS.bold, letterSpacing: 1.2, textTransform: 'uppercase' },
  productTitle: { color: COLORS.onSheetMuted, fontSize: 12, lineHeight: 16, fontFamily: FONTS.regular, marginTop: 4 },
  price: { color: COLORS.onSheet, fontSize: 13, fontFamily: FONTS.semibold, marginTop: 9 },
  lineBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  quantity: { height: 32, minWidth: 92, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#D7D7D7' },
  quantityButton: { width: 31, height: 30, alignItems: 'center', justifyContent: 'center' },
  quantityValue: { color: COLORS.onSheet, fontSize: 12, fontFamily: FONTS.medium },
  lineTotal: { color: COLORS.onSheet, fontSize: 12, fontFamily: FONTS.bold },
  // Space under the button so it does not touch the tab bar.
  summary: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 18, borderTopWidth: 1, borderTopColor: '#E6E6E6', gap: 10 },
  subtotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subtotalLabel: { color: COLORS.onSheet, fontSize: 11, fontFamily: FONTS.bold, letterSpacing: 1.1 },
  subtotal: { color: COLORS.onSheet, fontSize: 17, fontFamily: FONTS.bold },
  shipping: { color: COLORS.onSheetMuted, fontSize: 11, fontFamily: FONTS.regular },
  checkout: { height: 44, marginTop: 4, borderRadius: 22, backgroundColor: COLORS.onSheet, alignItems: 'center', justifyContent: 'center' },
  checkoutText: { color: COLORS.sheet, fontSize: 11, fontFamily: FONTS.bold, letterSpacing: 1.3 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36 },
  emptyTitle: { color: COLORS.onSheet, fontSize: 24, fontFamily: FONTS.regular, marginTop: 19 },
  emptyText: { color: COLORS.onSheetMuted, fontSize: 13, lineHeight: 19, textAlign: 'center', fontFamily: FONTS.regular, marginTop: 8 },
  continueButton: { minHeight: 48, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.onSheet, marginTop: 25 },
  continueText: { color: COLORS.sheet, fontSize: 10, fontFamily: FONTS.bold, letterSpacing: 1.1 },
  loading: { flex: 1, justifyContent: 'center' },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.55 },
});
