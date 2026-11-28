import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { Send } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS, FONTS, PAGE_TITLE, SCREEN } from '@/constants/theme';
import { api, mediaUrl, type Like } from '@/lib/api';
import { formatPrice } from '@/lib/format';

/** Photo, brand, price, a send shortcut and the price-drop badge. Long press to remove. */
function LikeItem({ like, onRemove }: { like: Like; onRemove: () => void }) {
  const dropped = like.price_at_like !== null;
  return (
    <Pressable
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      onPress={() => router.push(`/product/${like.id}`)}
      onLongPress={onRemove}
      accessibilityRole="button"
      accessibilityLabel={`${like.brand} ${like.title}`}
      accessibilityHint="Appui long pour retirer des favoris">
      <Image source={mediaUrl(like.image_url)} style={styles.image} contentFit="cover" contentPosition="top" cachePolicy="memory-disk" />
      {dropped && like.price_at_like !== null && (
        <Text style={styles.dropBadge}>-{Math.round((1 - like.price / like.price_at_like) * 100)} %</Text>
      )}
      <Pressable
        style={styles.send}
        onPress={() => router.push(`/send/${like.id}`)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Envoyer ${like.title} à un ami`}>
        <Send size={16} color="#FFFFFF" strokeWidth={2.2} />
      </Pressable>
      <View style={styles.info}>
        <Text style={styles.brand} numberOfLines={1}>{like.brand}</Text>
        <Text style={[styles.price, dropped && styles.dropped]}>{formatPrice(like.price, like.currency)}</Text>
      </View>
    </Pressable>
  );
}

export function LikesGrid() {
  const [likes, setLikes] = useState<Like[] | null>(null);

  const load = useCallback(() => {
    api.likes().then(setLikes, () => setLikes([]));
  }, []);
  useFocusEffect(load);

  const removeLike = (like: Like) =>
    Alert.alert('Retirer des favoris ?', like.title, [
      { text: 'Garder', style: 'cancel' },
      {
        text: 'Retirer',
        style: 'destructive',
        onPress: () => api.removeLike(like.id).then(load, () => undefined),
      },
    ]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{STRINGS.likesTitle}</Text>
        {!!likes?.length && <Text style={styles.count}>{likes.length}</Text>}
      </View>
      <FlatList
        data={likes ?? []}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <LikeItem like={item} onRemove={() => removeLike(item)} />}
        ListEmptyComponent={likes ? <Text style={styles.empty}>{STRINGS.likesEmpty}</Text> : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  header: { flexDirection: 'row', alignItems: 'baseline', gap: 10, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 14 },
  title: PAGE_TITLE,
  count: { fontSize: 16, fontFamily: FONTS.medium, color: COLORS.textMuted },
  list: { paddingBottom: 24, gap: 2 },
  row: { gap: 2 },
  item: { flex: 1, maxWidth: '50%' },
  pressed: { opacity: 0.85 },
  image: { width: '100%', aspectRatio: 3 / 4, backgroundColor: COLORS.surface },
  dropBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: COLORS.like,
    color: '#0B0B0B',
    fontSize: 12,
    fontFamily: FONTS.extrabold,
  },
  send: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  info: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 14, gap: 2 },
  brand: { fontSize: 13, fontFamily: FONTS.semibold, color: COLORS.text },
  price: { fontSize: 14, fontFamily: FONTS.bold, color: COLORS.text },
  dropped: { color: COLORS.like },
  empty: { textAlign: 'center', fontSize: 15, lineHeight: 21, fontFamily: FONTS.regular, color: COLORS.textMuted, marginTop: 80, paddingHorizontal: 40 },
});
