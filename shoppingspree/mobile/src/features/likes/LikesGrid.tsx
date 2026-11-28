import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';
import { api, type Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';

function LikeItem({ product }: { product: Product }) {
  return (
    <Pressable
      style={styles.item}
      onPress={() => router.push(`/product/${product.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${product.brand} ${product.title}`}>
      <Image source={product.image_url} style={styles.image} contentFit="contain" />
      <View style={styles.itemInfo}>
        <Text style={styles.brand} numberOfLines={1}>
          {product.brand}
        </Text>
        <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
      </View>
    </Pressable>
  );
}

export function LikesGrid() {
  const [likes, setLikes] = useState<Product[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      api.likes().then(setLikes, () => setLikes((l) => l ?? []));
    }, []),
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Text style={styles.title}>{STRINGS.likesTitle}</Text>
      <FlatList
        data={likes ?? []}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <LikeItem product={item} />}
        ListEmptyComponent={
          likes ? <Text style={styles.empty}>{STRINGS.likesEmpty}</Text> : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text, paddingHorizontal: 16, paddingTop: 8 },
  list: { padding: 12, gap: 12 },
  row: { gap: 12 },
  item: { flex: 1, maxWidth: '50%', backgroundColor: COLORS.card, borderRadius: 16, overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 0.8, backgroundColor: '#FFFFFF' },
  itemInfo: { padding: 10, gap: 2 },
  brand: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  price: { fontSize: 14, color: COLORS.textSecondary },
  empty: { textAlign: 'center', color: COLORS.textSecondary, marginTop: 60, paddingHorizontal: 32 },
});
