import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Ellipsis, Share2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS, SCREEN } from '@/constants/theme';
import { api, mediaUrl, type Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { social, type Conversation } from '@/lib/social';

import { Avatar } from './Avatar';

/** After a like: pick a friend, the product lands in your chat with them. Or share as a story. */
export function SendToFriend() {
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [friends, setFriends] = useState<Conversation[] | null>(null);
  const [sending, setSending] = useState<string | null>(null);

  useEffect(() => {
    api.product(Number(productId)).then(setProduct, () => undefined);
    social.conversations().then(setFriends, () => setFriends([]));
  }, [productId]);

  const send = async (username: string) => {
    setSending(username);
    try {
      await social.send(username, { product_id: Number(productId) });
      router.replace(`/chat/${username}`);
    } catch (e) {
      Alert.alert('Envoi impossible', e instanceof Error ? e.message : undefined);
      setSending(null);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Text style={styles.title}>Partager</Text>
      {product && (
        <View style={styles.product}>
          <Image source={mediaUrl(product.image_url)} style={styles.thumb} contentFit="cover" contentPosition="top" />
          <View style={styles.flex}>
            <Text style={styles.brand} numberOfLines={1}>{product.brand}</Text>
            <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
          </View>
        </View>
      )}
      <View style={styles.options}>
        <Pressable style={styles.story} onPress={() => router.replace(`/story/${productId}`)} accessibilityRole="button">
          <Share2 size={20} color={COLORS.text} strokeWidth={2.1} />
          <Text style={styles.storyText}>Story</Text>
        </Pressable>
        <Pressable
          style={styles.story}
          onPress={() =>
            product &&
            Share.share({
              message: `${product.brand} – ${product.title} à ${formatPrice(product.price, product.currency)}, trouvé sur ShoppingSpree`,
            })
          }
          accessibilityRole="button">
          <Ellipsis size={20} color={COLORS.text} strokeWidth={2.1} />
          <Text style={styles.storyText}>Autres apps</Text>
        </Pressable>
      </View>
      <Text style={styles.section}>Envoyer à un ami</Text>
      {friends === null ? (
        <ActivityIndicator color={COLORS.text} style={styles.loader} />
      ) : (
        <FlatList
          data={friends}
          keyExtractor={(c) => c.friend.username}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable style={styles.row} onPress={() => send(item.friend.username)} disabled={sending !== null} accessibilityRole="button">
              <Avatar person={item.friend} size={46} />
              <Text style={[styles.name, styles.flex]}>{item.friend.display_name}</Text>
              {sending === item.friend.username ? (
                <ActivityIndicator color={COLORS.text} />
              ) : (
                <Text style={styles.sendText}>Envoyer</Text>
              )}
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>Pas encore d’amis. Cherche-les dans Messages et suivez-vous l’un l’autre.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  flex: { flex: 1 },
  title: { color: COLORS.text, fontFamily: FONTS.extrabold, fontSize: 22, padding: 20, paddingBottom: 12 },
  product: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 },
  thumb: { width: 54, height: 70, borderRadius: 8, backgroundColor: COLORS.surface },
  brand: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 15 },
  price: { color: COLORS.textMuted, fontFamily: FONTS.medium, fontSize: 14 },
  options: { flexDirection: 'row', gap: 10, padding: 20, paddingBottom: 4 },
  section: { color: COLORS.textMuted, fontFamily: FONTS.semibold, fontSize: 13, paddingHorizontal: 20, paddingTop: 14 },
  story: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
  },
  storyText: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 15 },
  loader: { marginTop: 30 },
  list: { paddingHorizontal: 20, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  name: { color: COLORS.text, fontFamily: FONTS.semibold, fontSize: 16 },
  sendText: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 14 },
  empty: { color: COLORS.textMuted, fontFamily: FONTS.regular, fontSize: 15, textAlign: 'center', marginTop: 30, lineHeight: 21 },
});
