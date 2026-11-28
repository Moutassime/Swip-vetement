import { router, useFocusEffect } from 'expo-router';
import { ChevronLeft, SlidersHorizontal } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS, GLASS_BUTTON, GRADIENTS, PAGE_TITLE, SCREEN } from '@/constants/theme';
import { api, type Like, type Preferences, type StyleProfile } from '@/lib/api';
import { tagLabel } from '@/lib/format';

const SWATCHES: Record<string, string> = {
  beige: '#D6C6A9', black: '#292824', blue: '#547493', brown: '#785A42',
  copper: '#A46549', gold: '#B89B58', green: '#748365', grey: '#92918B',
  lavender: '#A795C1', maroon: '#77404C', mustard: '#B49A45', 'navy blue': '#33475E',
  olive: '#79805A', orange: '#C47742', pink: '#D7A3A6', purple: '#80648A',
  red: '#A74F57', silver: '#A5A7A4', white: '#FDFBF5', yellow: '#C1A748',
};
const COLOR_NAMES: Record<string, string> = {
  beige: 'Beige', black: 'Noir', blue: 'Bleu', brown: 'Marron', copper: 'Cuivre', gold: 'Or',
  green: 'Vert', grey: 'Gris', lavender: 'Lavande', maroon: 'Bordeaux', mustard: 'Moutarde',
  'navy blue': 'Bleu marine', olive: 'Kaki', orange: 'Orange', pink: 'Rose', purple: 'Violet',
  red: 'Rouge', silver: 'Argent', white: 'Blanc', yellow: 'Jaune',
};
const CATEGORY_NAMES: Record<string, string> = {
  Topwear: 'Hauts', Bottomwear: 'Bas', Dress: 'Robes', Shoes: 'Chaussures',
  Sandal: 'Sandales', Bags: 'Sacs', Watches: 'Montres', Eyewear: 'Lunettes', Headwear: 'Casquettes',
};
const KIND_NAMES: Record<string, string> = {
  style: 'Style', color: 'Couleur', brand: 'Marque', category: 'Catégorie', type: 'Type', price: 'Budget',
};

function summarizeColors(likes: Like[]) {
  const colors = new Set<string>();
  for (const like of likes) {
    if (like.color) colors.add(like.color);
  }
  return [...colors].slice(0, 5);
}

export default function ProfileScreen() {
  const [likes, setLikes] = useState<Like[] | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [styleProfile, setStyleProfile] = useState<StyleProfile | null>(null);

  useFocusEffect(
    useCallback(() => {
      api.likes().then(setLikes, () => setLikes([]));
      api.styleProfile().then(setStyleProfile, () => setStyleProfile(null));
      api.preferences().then(({ onboarded: _, ...saved }) => setPreferences(saved), () => undefined);
    }, []),
  );

  const colors = summarizeColors(likes ?? []);
  const categoryLabels = preferences?.categories.map((category) => CATEGORY_NAMES[category] ?? tagLabel(category)) ?? [];
  const audience = preferences?.gender === 'Men' ? 'Homme' : preferences?.gender === 'Women' ? 'Femme' : 'Tout';

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
            accessibilityRole="button"
            accessibilityLabel="Retour">
            <ChevronLeft size={24} color={COLORS.text} strokeWidth={2.4} />
          </Pressable>
          <Text style={styles.headerTitle}>Profil</Text>
          <Pressable style={styles.editButton} onPress={() => router.push('/onboarding')} accessibilityRole="button" accessibilityLabel="Modifier mes préférences">
            <SlidersHorizontal size={20} color={COLORS.text} strokeWidth={2.2} />
          </Pressable>
        </View>

        <View style={styles.identity}>
          <View style={styles.ring}>
            <View style={styles.avatar}><Text style={styles.avatarLetter}>S</Text></View>
          </View>
          <View style={styles.identityCopy}>
            <Text style={styles.identityTitle}>Ton vestiaire</Text>
            <Text style={styles.identityMeta}>
              {likes === null ? 'Chargement…' : `${likes.length} pièce${likes.length > 1 ? 's' : ''} gardée${likes.length > 1 ? 's' : ''}`}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Les styles que tu gardes</Text>
            <Text style={styles.sectionNote}>d’après tes favoris</Text>
          </View>
          {styleProfile === null ? (
            <ActivityIndicator color={COLORS.accent} />
          ) : styleProfile.swipe_count < 10 ? (
            <View style={styles.profileProgress}>
              <Text style={styles.note}>
                {`Encore ${10 - styleProfile.swipe_count} swipe${10 - styleProfile.swipe_count === 1 ? '' : 's'} pour révéler ton profil de style.`}
              </Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.min(100, styleProfile.swipe_count * 10)}%` }]} />
              </View>
            </View>
          ) : styleProfile.tags.length ? (
            styleProfile.tags.map((item) => (
              <View key={`${item.kind}:${item.tag}`} style={styles.styleRow}>
                <View style={styles.styleLabels}>
                  <Text style={styles.styleName}>{`${KIND_NAMES[item.kind] ?? item.kind} · ${tagLabel(item.tag)}`}</Text>
                  <Text style={styles.styleCount}>{item.percentage} %</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${item.percentage}%` }]} />
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.note}>Tes coups de cœur feront apparaître tes styles préférés ici.</Text>
          )}
        </View>

        <View style={styles.plainSection}>
          <Text style={styles.plainTitle}>Les couleurs que tu choisis</Text>
          {colors.length ? (
            <View style={styles.swatches}>
              {colors.map((color) => (
                <View key={color} style={styles.colorChip}>
                  <View style={[styles.swatch, { backgroundColor: SWATCHES[color.toLowerCase()] ?? COLORS.accent }]} />
                  <Text style={styles.colorName}>{COLOR_NAMES[color.toLowerCase()] ?? color}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.note}>Tes couleurs apparaîtront au fil de tes favoris.</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tes préférences</Text>
          <View style={styles.preferenceRows}>
            <View style={styles.preferenceRow}><Text style={styles.preferenceKey}>Pour</Text><Text style={styles.preferenceValue}>{preferences ? audience : '—'}</Text></View>
            <View style={styles.preferenceRow}><Text style={styles.preferenceKey}>Budget max</Text><Text style={styles.preferenceValue}>{preferences?.budget_max ? `${preferences.budget_max} €` : 'Sans limite'}</Text></View>
            {categoryLabels.length > 0 && <View style={styles.preferenceRow}><Text style={styles.preferenceKey}>Catégories</Text><Text style={styles.preferenceValue}>{categoryLabels.join(', ')}</Text></View>}
          </View>
          <Pressable style={({ pressed }) => [styles.preferencesButton, pressed && styles.pressed]} onPress={() => router.push('/onboarding')} accessibilityRole="button">
            <Text style={styles.preferencesButtonText}>Modifier mes préférences</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 28, gap: 22 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  backButton: GLASS_BUTTON,
  headerTitle: { ...PAGE_TITLE, flex: 1 },
  editButton: GLASS_BUTTON,
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ring: { width: 76, height: 76, borderRadius: 38, padding: 3, experimental_backgroundImage: GRADIENTS.ring },
  avatar: {
    flex: 1,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.purple,
  },
  avatarLetter: { color: COLORS.text, fontSize: 26, fontFamily: FONTS.bold },
  identityCopy: { gap: 4 },
  identityTitle: { color: COLORS.text, fontSize: 20, fontFamily: FONTS.bold },
  identityMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontFamily: FONTS.regular },
  section: {
    padding: 18,
    gap: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  sectionTitle: { color: COLORS.text, fontSize: 17, fontFamily: FONTS.bold },
  sectionNote: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontFamily: FONTS.regular },
  plainSection: { gap: 10 },
  plainTitle: { color: COLORS.text, fontSize: 15, fontFamily: FONTS.bold },
  styleRow: { gap: 6 },
  profileProgress: { gap: 8 },
  styleLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  styleName: { color: COLORS.text, fontSize: 14, fontFamily: FONTS.semibold },
  styleCount: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontFamily: FONTS.semibold, fontVariant: ['tabular-nums'] },
  track: { height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.12)' },
  fill: { height: '100%', borderRadius: 5, experimental_backgroundImage: GRADIENTS.bar },
  note: { color: COLORS.textMuted, fontSize: 14, lineHeight: 20, fontFamily: FONTS.regular },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  colorChip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  colorName: { color: COLORS.text, fontSize: 14, fontFamily: FONTS.semibold },
  preferenceRows: { gap: 11 },
  preferenceRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 },
  preferenceKey: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontFamily: FONTS.regular },
  preferenceValue: { flex: 1, color: COLORS.text, fontSize: 14, fontFamily: FONTS.semibold, textAlign: 'right' },
  preferencesButton: {
    height: 52,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  preferencesButtonText: { color: COLORS.text, fontSize: 15, fontFamily: FONTS.bold },
  pressed: { opacity: 0.76 },
});
