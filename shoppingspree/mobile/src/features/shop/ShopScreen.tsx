import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import { Search, ShoppingBag, Plus } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS } from '@/constants/theme';
import { api, mediaUrl, type Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';

const PAGE_SIZE = 48;
const CATEGORIES = [
  { value: '', label: 'TOUT' },
  { value: 'Topwear', label: 'HAUTS' },
  { value: 'Bottomwear', label: 'BAS' },
  { value: 'Dress', label: 'ROBES' },
  { value: 'Shoes', label: 'CHAUSSURES' },
  { value: 'Bags', label: 'SACS' },
  { value: 'Watches', label: 'ACCESSOIRES' },
];

function ShopProduct({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  return (
    <View style={styles.product}>
      <Pressable onPress={() => router.push(`/product/${product.id}`)} accessibilityRole="button">
        <Image
          source={mediaUrl(product.image_url)}
          style={styles.productImage}
          contentFit="cover"
          contentPosition="top"
          cachePolicy="memory-disk"
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ajouter ${product.title} au panier`}
        onPress={() => onAdd(product)}
        style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
        <Plus size={19} color={COLORS.onSheet} strokeWidth={1.8} />
      </Pressable>
      <Pressable onPress={() => router.push(`/product/${product.id}`)} style={styles.productInfo}>
        <Text style={styles.brand} numberOfLines={1}>{product.brand}</Text>
        <Text style={styles.productTitle} numberOfLines={2}>{product.title}</Text>
        <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
      </Pressable>
    </View>
  );
}

export function ShopScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const offset = useRef(0);
  const fetching = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 220);
    return () => clearTimeout(timer);
  }, [search]);

  const loadFirstPage = useCallback(async () => {
    offset.current = 0;
    fetching.current = true;
    try {
      const result = await api.catalog(query, category, PAGE_SIZE, 0);
      setError(null);
      setProducts(result);
      offset.current = result.length;
      setHasMore(result.length === PAGE_SIZE);
    } catch (e) {
      setProducts([]);
      setError(e instanceof Error ? e.message : 'Catalogue indisponible.');
    } finally {
      fetching.current = false;
      setLoading(false);
    }
  }, [category, query]);

  useEffect(() => {
    const timer = setTimeout(() => { void loadFirstPage(); }, 0);
    return () => clearTimeout(timer);
  }, [loadFirstPage]);

  useFocusEffect(
    useCallback(() => {
      api.cart().then((cart) => setCartCount(cart.item_count)).catch(() => undefined);
    }, []),
  );

  const loadMore = async () => {
    if (fetching.current || loading || !hasMore) return;
    fetching.current = true;
    setLoadingMore(true);
    try {
      const result = await api.catalog(query, category, PAGE_SIZE, offset.current);
      setProducts((current) => [...current, ...result]);
      offset.current += result.length;
      setHasMore(result.length === PAGE_SIZE);
    } catch {
      setHasMore(false);
    } finally {
      fetching.current = false;
      setLoadingMore(false);
    }
  };

  const addToCart = async (product: Product) => {
    try {
      const cart = await api.addCartItem(product.id);
      setCartCount(cart.item_count);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ajout au panier impossible.');
    }
  };

  const header = (
    <View>
      <View style={styles.topline}>
        <Text style={styles.wordmark}>SHOPPINGSPREE</Text>
          <Pressable onPress={() => router.navigate('/(tabs)/cart')} style={styles.bagButton} accessibilityLabel="Ouvrir le panier">
          <ShoppingBag size={21} color={COLORS.onSheet} strokeWidth={1.6} />
          {cartCount > 0 && <View style={styles.bagBadge}><Text style={styles.bagBadgeText}>{cartCount > 99 ? '99+' : cartCount}</Text></View>}
        </Pressable>
      </View>
      <View style={styles.intro}>
        <Text style={styles.kicker}>LA SÉLECTION DU MOMENT</Text>
        <Text style={styles.heading}>À porter{ '\n' }maintenant.</Text>
      </View>
      <View style={styles.searchBox}>
        <Search size={18} color={COLORS.onSheetMuted} strokeWidth={1.7} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Chercher une pièce ou une marque"
          placeholderTextColor={COLORS.onSheetMuted}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Rechercher dans la boutique"
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
        {CATEGORIES.map((item) => (
          <Pressable key={item.value || 'all'} onPress={() => setCategory(item.value)} style={styles.categoryButton}>
            <Text style={[styles.categoryText, category === item.value && styles.categorySelected]}>{item.label}</Text>
            {category === item.value && <View style={styles.categoryLine} />}
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.resultsHead}>
        <Text style={styles.resultsTitle}>{query ? 'RÉSULTATS' : category ? CATEGORIES.find((c) => c.value === category)?.label : 'NOUVEAUTÉS'}</Text>
        {!loading && <Text style={styles.resultsCount}>{products.length}{hasMore ? '+' : ''} PIÈCES</Text>}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar style="dark" />
      {loading && products.length === 0 ? (
        <View style={styles.loading}><ActivityIndicator color={COLORS.onSheet} /></View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.list}
          ListHeaderComponent={header}
          renderItem={({ item }) => <ShopProduct product={item} onAdd={addToCart} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.55}
          ListFooterComponent={loadingMore ? <ActivityIndicator style={styles.footerLoading} color={COLORS.onSheet} /> : undefined}
          ListEmptyComponent={!loading ? <Text style={styles.empty}>{error ? 'Réessaie quand la connexion au serveur sera rétablie.' : 'Aucune pièce trouvée.'}</Text> : undefined}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.sheet },
  list: { paddingBottom: 28 },
  topline: { height: 58, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { color: COLORS.onSheet, fontSize: 14, fontFamily: FONTS.black, letterSpacing: 2.1 },
  bagButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  bagBadge: { position: 'absolute', top: 1, right: 0, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.onSheet },
  bagBadgeText: { color: COLORS.sheet, fontSize: 9, fontFamily: FONTS.bold },
  intro: { paddingHorizontal: 20, paddingTop: 21, paddingBottom: 22 },
  kicker: { color: COLORS.onSheetMuted, fontSize: 10, fontFamily: FONTS.bold, letterSpacing: 2 },
  heading: { marginTop: 9, color: COLORS.onSheet, fontSize: 39, lineHeight: 42, letterSpacing: -1.8, fontFamily: FONTS.regular },
  searchBox: { minHeight: 46, marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, borderBottomWidth: 1, borderBottomColor: '#CFCFCF' },
  searchInput: { flex: 1, height: 45, color: COLORS.onSheet, fontSize: 13, fontFamily: FONTS.regular, paddingVertical: 0 },
  categoryRow: { gap: 22, paddingHorizontal: 20, paddingTop: 19, paddingBottom: 6 },
  categoryButton: { gap: 8, alignItems: 'center' },
  categoryText: { color: COLORS.onSheetMuted, fontSize: 10, fontFamily: FONTS.semibold, letterSpacing: 1 },
  categorySelected: { color: COLORS.onSheet, fontFamily: FONTS.bold },
  categoryLine: { width: '100%', height: 1, backgroundColor: COLORS.onSheet },
  resultsHead: { height: 48, marginTop: 8, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resultsTitle: { color: COLORS.onSheet, fontSize: 11, fontFamily: FONTS.bold, letterSpacing: 1.4 },
  resultsCount: { color: COLORS.onSheetMuted, fontSize: 10, fontFamily: FONTS.medium, letterSpacing: 0.8 },
  gridRow: { gap: 1 },
  product: { width: '49.85%', marginBottom: 17 },
  productImage: { width: '100%', aspectRatio: 0.72, backgroundColor: '#F1F1F1' },
  addButton: { position: 'absolute', right: 9, top: 9, width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.12, shadowRadius: 4, elevation: 2 },
  productInfo: { paddingHorizontal: 11, paddingTop: 10, gap: 3 },
  brand: { color: COLORS.onSheet, fontSize: 10, fontFamily: FONTS.bold, letterSpacing: 1.1, textTransform: 'uppercase' },
  productTitle: { minHeight: 31, color: COLORS.onSheetMuted, fontSize: 11, lineHeight: 15, fontFamily: FONTS.regular },
  price: { marginTop: 2, color: COLORS.onSheet, fontSize: 12, fontFamily: FONTS.semibold },
  loading: { flex: 1, justifyContent: 'center' },
  footerLoading: { paddingVertical: 20 },
  error: { paddingHorizontal: 20, paddingTop: 10, color: '#A33A3A', fontSize: 12, fontFamily: FONTS.medium },
  empty: { marginTop: 22, padding: 24, textAlign: 'center', color: COLORS.onSheetMuted, fontSize: 13, fontFamily: FONTS.regular },
  pressed: { opacity: 0.76 },
});
