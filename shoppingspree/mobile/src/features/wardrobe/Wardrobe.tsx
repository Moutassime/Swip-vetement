import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { Plus, RefreshCw, Shirt, Sparkles } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { ProductTile } from '@/components/ProductTile';
import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, PAGE_TITLE, RADIUS, SCREEN } from '@/constants/theme';
import { api, mediaUrl, type MissingPiece, type Outfit, type WardrobeItem } from '@/lib/api';
import { STYLE_NAMES } from '@/lib/labels';

const PICKER: ImagePicker.ImagePickerOptions = {
  mediaTypes: 'images',
  allowsEditing: true,
  aspect: [3, 4],
  quality: 0.7, // also converts HEIC to JPEG
};

/** Permissions are asked only here, when the user actually adds a piece. */
async function pickPhoto(source: 'camera' | 'library'): Promise<string | null> {
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      Alert.alert('Appareil photo', 'Autorise l’accès dans les réglages pour prendre une photo.');
      return null;
    }
  }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(PICKER)
      : await ImagePicker.launchImageLibraryAsync(PICKER);
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}

/** Camera or library, then the tag form. Also opened by the + tab. */
export function addPiece() {
  const open = async (source: 'camera' | 'library') => {
    const photo = await pickPhoto(source);
    if (photo) router.push({ pathname: '/wardrobe-item', params: { photo } });
  };
  Alert.alert('Ajouter un vêtement', undefined, [
    { text: 'Prendre une photo', onPress: () => open('camera') },
    { text: 'Choisir dans la galerie', onPress: () => open('library') },
    { text: 'Annuler', style: 'cancel' },
  ]);
}

function Thumb({ item, size }: { item: WardrobeItem; size: 'small' | 'large' }) {
  return (
    <Image
      source={mediaUrl(item.image_url)}
      style={size === 'small' ? styles.thumbSmall : styles.thumbLarge}
      contentFit="cover"
      cachePolicy="memory-disk"
    />
  );
}

function OutfitSection({ items }: { items: WardrobeItem[] }) {
  const [style, setStyle] = useState<string | null>(null);
  const [skip, setSkip] = useState(0);
  // Results are tagged with the request they answer: a stale one reads as "loading".
  const key = `${style}|${skip}|${items.map((i) => `${i.id}${i.category}${i.color}${i.style}`).join()}`;
  const [result, setResult] = useState<{ key: string; outfit: Outfit | null } | null>(null);
  const outfit = result?.key === key ? result.outfit : undefined;

  useEffect(() => {
    api.outfits(style, skip).then(
      (list) => setResult({ key, outfit: list[0] ?? null }),
      () => setResult({ key, outfit: null }),
    );
  }, [key, style, skip]);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <Sparkles size={18} color={COLORS.accent} strokeWidth={2.2} />
        <Text style={styles.sectionTitle}>Une tenue avec ce que tu as</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="Tout" selected={style === null} onPress={() => { setStyle(null); setSkip(0); }} />
        {Object.entries(STYLE_NAMES).map(([value, label]) => (
          <Chip key={value} label={label} selected={style === value} onPress={() => { setStyle(value); setSkip(0); }} />
        ))}
      </ScrollView>
      {outfit === undefined ? (
        <ActivityIndicator color={COLORS.accent} style={styles.loader} />
      ) : outfit === null ? (
        <Text style={styles.note}>
          Ajoute au moins un haut, un bas et des chaussures (ou une robe et des chaussures) qui vont ensemble.
        </Text>
      ) : (
        <View style={styles.card}>
          <View style={styles.outfitRow}>
            {outfit.items.map((item) => (
              <Thumb key={item.id} item={item} size="large" />
            ))}
          </View>
          {outfit.reasons.map((reason) => (
            <Text key={reason} style={styles.reason}>· {reason}</Text>
          ))}
          <Pressable
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            onPress={() => setSkip((s) => s + 1)}
            accessibilityRole="button">
            <RefreshCw size={16} color={COLORS.text} strokeWidth={2.2} />
            <Text style={styles.secondaryText}>Autre tenue</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function MissingSection({ items }: { items: WardrobeItem[] }) {
  const [gaps, setGaps] = useState<MissingPiece[]>([]);
  useEffect(() => {
    api.missingPieces().then(setGaps, () => setGaps([]));
  }, [items]);
  if (gaps.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <Shirt size={18} color={COLORS.accent} strokeWidth={2.2} />
        <Text style={styles.sectionTitle}>Ce qui compléterait ton dressing</Text>
      </View>
      {gaps.map((gap) => (
        <View key={`${gap.category}-${gap.color}`} style={styles.card}>
          <Text style={styles.gapReason}>{gap.reason}</Text>
          <View style={styles.worksWith}>
            <Text style={styles.small}>Avec :</Text>
            {gap.works_with.map((item) => (
              <Thumb key={item.id} item={item} size="small" />
            ))}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.products}>
            {gap.products.map((p) => (
              <ProductTile key={p.id} product={p} />
            ))}
          </ScrollView>
        </View>
      ))}
      <Text style={styles.small}>{STRINGS.affiliateNotice}</Text>
    </View>
  );
}

/** My Wardrobe: owned pieces, outfits made from them, and the pieces that would add most. */
export function Wardrobe() {
  const [items, setItems] = useState<WardrobeItem[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      api.wardrobe().then(setItems, () => setItems([]));
    }, []),
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Dressing</Text>
          <Pressable
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
            onPress={addPiece}
            accessibilityRole="button"
            accessibilityLabel="Ajouter un vêtement">
            <Plus size={22} color={COLORS.onButton} strokeWidth={2.6} />
          </Pressable>
        </View>

        {items === null ? (
          <ActivityIndicator color={COLORS.accent} style={styles.loader} />
        ) : items.length === 0 ? (
          <Pressable style={styles.empty} onPress={addPiece} accessibilityRole="button">
            <Shirt size={34} color={COLORS.text} strokeWidth={1.8} />
            <Text style={styles.emptyTitle}>Ajoute tes vêtements</Text>
            <Text style={styles.note}>
              Prends-les en photo pour composer des tenues avec ce que tu as déjà. C’est facultatif : le swipe
              marche sans.
            </Text>
          </Pressable>
        ) : (
          <>
            <Text style={styles.count}>
              {items.length} pièce{items.length > 1 ? 's' : ''} · touche une pièce pour la corriger
            </Text>
            <View style={styles.grid}>
              {items.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => router.push({ pathname: '/wardrobe-item', params: { id: String(item.id) } })}
                  accessibilityRole="button"
                  accessibilityLabel="Modifier ce vêtement"
                  style={({ pressed }) => [styles.gridCell, pressed && styles.pressed]}>
                  <Image source={mediaUrl(item.image_url)} style={styles.gridImage} contentFit="cover" cachePolicy="memory-disk" />
                </Pressable>
              ))}
            </View>
            <OutfitSection items={items} />
            <MissingSection items={items} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 32, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: PAGE_TITLE,
  addButton: { ...BUTTON, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  loader: { marginVertical: 30 },
  count: { fontSize: 14, fontFamily: FONTS.regular, color: COLORS.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridCell: { width: '31.5%', aspectRatio: 3 / 4, borderRadius: 16, overflow: 'hidden', backgroundColor: COLORS.glass },
  gridImage: { width: '100%', height: '100%' },
  empty: {
    alignItems: 'center',
    gap: 10,
    padding: 28,
    marginTop: 20,
    borderRadius: RADIUS.tile,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.3)',
  },
  emptyTitle: { fontSize: 18, fontFamily: FONTS.bold, color: COLORS.text },
  note: { fontSize: 14, lineHeight: 20, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center' },
  section: { gap: 12, marginTop: 10 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 17, fontFamily: FONTS.bold, color: COLORS.text },
  chips: { gap: 8 },
  card: {
    gap: 10,
    padding: 14,
    borderRadius: RADIUS.tile,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  outfitRow: { flexDirection: 'row', gap: 8 },
  thumbLarge: { flex: 1, aspectRatio: 3 / 4, borderRadius: 14, backgroundColor: COLORS.glass },
  thumbSmall: { width: 34, height: 44, borderRadius: 8, backgroundColor: COLORS.glass },
  reason: { fontSize: 14, lineHeight: 20, fontFamily: FONTS.regular, color: COLORS.text },
  secondary: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  secondaryText: { fontSize: 15, fontFamily: FONTS.bold, color: COLORS.text },
  gapReason: { fontSize: 15, lineHeight: 21, fontFamily: FONTS.semibold, color: COLORS.text },
  worksWith: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  small: { fontSize: 12, fontFamily: FONTS.regular, color: COLORS.textMuted },
  products: { gap: 12 },
  pressed: { opacity: 0.85 },
});
