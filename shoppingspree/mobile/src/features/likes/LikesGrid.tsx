import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS, RADIUS, SHADOW } from '@/constants/theme';
import { api, type Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';

function LikeItem({ product }: { product: Product }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      onPress={() => router.push(`/product/${product.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${product.brand} ${product.title}`}>
      <Image
        source={product.image_url}
        style={styles.image}
        contentFit="cover"
        contentPosition="top"
        cachePolicy="memory-disk"
      />
      <View style={styles.itemInfo}>
        <Text style={styles.brand} numberOfLines={1}>
          {product.brand}
        </Text>
        <Text style={styles.itemTitle} numberOfLines={1}>
          {product.sub_category}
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
      <View style={styles.header}>
        <Text style={styles.title}>{STRINGS.likesTitle}</Text>
        {likes && likes.length > 0 && (
          <Text style={styles.count}>{STRINGS.likesCount(likes.length)}</Text>
        )}
      </View>
      <FlatList
        data={likes ?? []}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <LikeItem product={item} />}
        ListEmptyComponent={
          likes ? (
            <View style={styles.empty}>
              <Ionicons name="heart-outline" size={44} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>{STRINGS.likesEmpty}</Text>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 4 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.text, letterSpacing: -0.8 },
  count: { fontSize: 14, color: COLORS.textMuted, marginTop: 2 },
  list: { padding: 14, gap: 14 },
  row: { gap: 14 },
  item: {
    flex: 1,
    maxWidth: '50%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.tile,
    overflow: 'hidden',
    boxShadow: SHADOW.button,
  },
  pressed: { opacity: 0.85 },
  image: { width: '100%', aspectRatio: 3 / 4, backgroundColor: COLORS.border },
  itemInfo: { paddingHorizontal: 12, paddingVertical: 10, gap: 1 },
  brand: { fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', color: COLORS.text },
  itemTitle: { fontSize: 13, color: COLORS.textMuted },
  price: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 4 },
  empty: { alignItems: 'center', gap: 12, marginTop: 100, paddingHorizontal: 40 },
  emptyText: { textAlign: 'center', fontSize: 15, lineHeight: 21, color: COLORS.textMuted },
});
