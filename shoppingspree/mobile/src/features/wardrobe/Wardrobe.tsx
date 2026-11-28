import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { Plus, RefreshCw, SlidersHorizontal } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glass } from '@/components/Glass';
import { ProductTile } from '@/components/ProductTile';
import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, PAGE_TITLE, RADIUS, SCREEN } from '@/constants/theme';
import { api, mediaUrl, type MissingPiece, type Outfit, type StyleProfile, type WardrobeItem } from '@/lib/api';
import { tagLabel } from '@/lib/format';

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

const STYLE_SWIPES = 10;

function Thumb({ item }: { item: WardrobeItem }) {
  return (
    <Image
      source={mediaUrl(item.image_url)}
      style={styles.thumb}
      contentFit="cover"
      cachePolicy="memory-disk"
    />
  );
}

/** One line: what the swipes taught us, or how many swipes until we know. */
function StyleLine({ profile }: { profile: StyleProfile | null }) {
  if (!profile) return null;
  const left = STYLE_SWIPES - profile.swipe_count;
  if (left > 0) {
    return (
      <View style={styles.styleLine}>
        <Text style={styles.muted}>{`Swipe encore ${left} fois pour découvrir ton style`}</Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(profile.swipe_count / STYLE_SWIPES) * 100}%` }]} />
        </View>
      </View>
    );
  }
  const top = profile.tags.slice(0, 3).map((t) => tagLabel(t.tag));
  if (top.length === 0) return null;
  return (
    <View style={styles.styleLine}>
      <Text style={styles.muted}>Ton style</Text>
      <Text style={styles.styleTags}>{top.join(' · ')}</Text>
    </View>
  );
}

/** Empty state: what this tab does, in three steps, and one button. */
function Intro() {
  const steps = ['Prends en photo tes vêtements', 'On compose tes tenues', 'On te montre ce qui manque'];
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Compose des tenues avec ce que tu as déjà</Text>
      {steps.map((step, i) => (
        <View key={step} style={styles.step}>
          <Text style={styles.stepNumber}>{i + 1}</Text>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
      <Pressable style={({ pressed }) => [styles.primary, pressed && styles.pressed]} onPress={addPiece} accessibilityRole="button">
        <Plus size={20} color={COLORS.onButton} strokeWidth={2.6} />
        <Text style={styles.primaryText}>Ajouter un vêtement</Text>
      </Pressable>
    </View>
  );
}

function OutfitCard({ items }: { items: WardrobeItem[] }) {
  const [skip, setSkip] = useState(0);
  // Results are tagged with the request they answer: a stale one reads as "loading".
  const key = `${skip}|${items.map((i) => `${i.id}${i.category}${i.color}${i.style}`).join()}`;
  const [result, setResult] = useState<{ key: string; outfit: Outfit | null } | null>(null);
  const outfit = result?.key === key ? result.outfit : undefined;

  useEffect(() => {
    api.outfits(null, skip).then(
      (list) => setResult({ key, outfit: list[0] ?? null }),
      () => setResult({ key, outfit: null }),
    );
  }, [key, skip]);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Ta tenue du jour</Text>
      {outfit === undefined ? (
        <ActivityIndicator color={COLORS.accent} style={styles.loader} />
      ) : outfit === null ? (
        <Text style={styles.muted}>Ajoute un haut, un bas et des chaussures pour avoir ta première tenue.</Text>
      ) : (
        <>
          <View style={styles.outfitRow}>
            {outfit.items.map((item) => (
              <Thumb key={item.id} item={item} />
            ))}
          </View>
          <Text style={styles.muted}>{outfit.reasons[0]}</Text>
          <Pressable
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            onPress={() => setSkip((n) => n + 1)}
            accessibilityRole="button">
            <RefreshCw size={16} color={COLORS.text} strokeWidth={2.2} />
            <Text style={styles.secondaryText}>Une autre</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

/** The single most useful piece to add, with a few products to buy it. */
function MissingCard({ items }: { items: WardrobeItem[] }) {
  const [gap, setGap] = useState<MissingPiece | null>(null);
  useEffect(() => {
    api.missingPieces().then((list) => setGap(list[0] ?? null), () => setGap(null));
  }, [items]);
  if (!gap) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Il te manque</Text>
      <Text style={styles.muted}>{gap.reason}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.products}>
        {gap.products.map((p) => (
          <ProductTile key={p.id} product={p} />
        ))}
      </ScrollView>
      <Text style={styles.small}>{STRINGS.affiliateNotice}</Text>
    </View>
  );
}

/** My closet: style summary, today's outfit, the one missing piece, then the pieces. */
export function Wardrobe() {
  const [items, setItems] = useState<WardrobeItem[] | null>(null);
  const [profile, setProfile] = useState<StyleProfile | null>(null);

  useFocusEffect(
    useCallback(() => {
      api.wardrobe().then(setItems, () => setItems([]));
      api.styleProfile().then(setProfile, () => setProfile(null));
    }, []),
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Mon vestiaire</Text>
          <Pressable
            onPress={() => router.push('/onboarding')}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.preferences}
            style={({ pressed }) => pressed && styles.pressed}>
            <Glass style={styles.iconButton}>
              <SlidersHorizontal size={20} color={COLORS.text} strokeWidth={2.2} />
            </Glass>
          </Pressable>
        </View>
        <StyleLine profile={profile} />

        {items === null ? (
          <ActivityIndicator color={COLORS.accent} style={styles.loader} />
        ) : items.length === 0 ? (
          <Intro />
        ) : (
          <>
            <OutfitCard items={items} />
            <MissingCard items={items} />
            <Text style={styles.sectionTitle}>{`Mes vêtements (${items.length})`}</Text>
            <View style={styles.grid}>
              <Pressable
                onPress={addPiece}
                accessibilityRole="button"
                accessibilityLabel="Ajouter un vêtement"
                style={({ pressed }) => [styles.gridCell, styles.addCell, pressed && styles.pressed]}>
                <Plus size={26} color={COLORS.text} strokeWidth={2.4} />
              </Pressable>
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
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  loader: { marginVertical: 24 },
  styleLine: { gap: 6 },
  styleTags: { fontSize: 18, fontFamily: FONTS.bold, color: COLORS.text },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.14)' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: COLORS.accent },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: RADIUS.tile,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  cardTitle: { fontSize: 18, fontFamily: FONTS.bold, color: COLORS.text },
  muted: { fontSize: 14, lineHeight: 20, fontFamily: FONTS.regular, color: COLORS.textMuted },
  small: { fontSize: 12, fontFamily: FONTS.regular, color: COLORS.textMuted },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    textAlign: 'center',
    lineHeight: 28,
    fontSize: 14,
    fontFamily: FONTS.bold,
    color: COLORS.ink,
    backgroundColor: COLORS.accent,
  },
  stepText: { flex: 1, fontSize: 15, fontFamily: FONTS.medium, color: COLORS.text },
  primary: { ...BUTTON, height: 52, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  primaryText: { fontSize: 16, fontFamily: FONTS.extrabold, color: COLORS.onButton },
  outfitRow: { flexDirection: 'row', gap: 8 },
  thumb: { flex: 1, aspectRatio: 3 / 4, borderRadius: 14, backgroundColor: COLORS.glass },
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
  products: { gap: 12 },
  sectionTitle: { fontSize: 17, fontFamily: FONTS.bold, color: COLORS.text, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridCell: { width: '31.5%', aspectRatio: 3 / 4, borderRadius: 16, overflow: 'hidden', backgroundColor: COLORS.glass },
  addCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'transparent',
  },
  gridImage: { width: '100%', height: '100%' },
  pressed: { opacity: 0.85 },
});
