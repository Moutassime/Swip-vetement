import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, SCREEN } from '@/constants/theme';
import { api, mediaUrl, type Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { useAccount } from '@/lib/social';

/** 9:16 story card (photo, brand, price, @username) captured as an image and shared. */
export function StoryShare() {
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const username = useAccount();
  const [product, setProduct] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const shot = useRef<ViewShotRef>(null);

  useEffect(() => {
    api.product(Number(productId)).then(setProduct, () => undefined);
  }, [productId]);

  const share = async () => {
    if (!shot.current?.capture) return;
    setBusy(true);
    try {
      const uri = await shot.current.capture();
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Partager en story' });
      router.back();
    } catch (e) {
      Alert.alert('Partage impossible', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      {product ? (
        <ViewShot ref={shot} options={{ format: 'png', quality: 1, width: 1080, height: 1920 }} style={styles.card}>
          <Image source={mediaUrl(product.image_url)} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
          <View style={styles.scrim}>
            <Text style={styles.brand}>{product.brand}</Text>
            <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
            <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
            <Text style={styles.footer}>{`${STRINGS.appName}${username ? ` · @${username}` : ''}`}</Text>
          </View>
        </ViewShot>
      ) : (
        <ActivityIndicator color={COLORS.text} style={styles.card} />
      )}
      <Pressable
        style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}
        onPress={share}
        disabled={busy || !product}
        accessibilityRole="button">
        {busy ? <ActivityIndicator color={COLORS.onButton} /> : <Text style={styles.buttonText}>Partager en story</Text>}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { ...SCREEN, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 20 },
  card: { width: '78%', aspectRatio: 9 / 16, borderRadius: 18, overflow: 'hidden', backgroundColor: COLORS.surface },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    paddingTop: 80,
    gap: 4,
    experimental_backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.85) 100%)',
  },
  brand: { color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 13, letterSpacing: 1.4, textTransform: 'uppercase' },
  title: { color: '#FFFFFF', fontFamily: FONTS.extrabold, fontSize: 22 },
  price: { color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 20 },
  footer: { color: 'rgba(255,255,255,0.8)', fontFamily: FONTS.semibold, fontSize: 13, marginTop: 10 },
  button: { ...BUTTON, width: '78%', height: 52, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: COLORS.onButton, fontFamily: FONTS.bold, fontSize: 16 },
  pressed: { opacity: 0.8 },
});
