import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { BUTTON, COLORS, FONTS, RADIUS, SCREEN } from '@/constants/theme';
import { api, mediaUrl, type WardrobeTags } from '@/lib/api';
import { CATEGORY_NAMES, colorName, STYLE_NAMES, swatch, WARDROBE_COLORS } from '@/lib/labels';

/**
 * Tag a new photo (`photo` param) or correct an existing piece (`id` param).
 * The user picks the tags: nothing is guessed from the image.
 */
export function WardrobeItemForm() {
  const params = useLocalSearchParams<{ id?: string; photo?: string }>();
  const editingId = params.id ? Number(params.id) : null;
  const [photo, setPhoto] = useState(params.photo ?? null);
  const [tags, setTags] = useState<WardrobeTags>({ category: 'Topwear', color: 'Black', style: null });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingId === null) return;
    api.wardrobe().then((items) => {
      const item = items.find((i) => i.id === editingId);
      if (!item) return;
      setPhoto(mediaUrl(item.image_url));
      setTags({ category: item.category, color: item.color, style: item.style });
    }, () => undefined);
  }, [editingId]);

  const save = async () => {
    if (!photo) return;
    setSaving(true);
    try {
      if (editingId === null) await api.addWardrobeItem(photo, tags);
      else await api.updateWardrobeItem(editingId, tags);
      router.back();
    } catch (e) {
      Alert.alert('Enregistrement impossible', e instanceof Error ? e.message : undefined);
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert('Retirer ce vêtement ?', 'La photo est supprimée du serveur.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Retirer',
        style: 'destructive',
        onPress: async () => {
          if (editingId === null) return;
          await api.deleteWardrobeItem(editingId).catch(() => undefined);
          router.back();
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{editingId === null ? 'Nouveau vêtement' : 'Modifier'}</Text>
        {photo ? (
          <Image source={photo} style={styles.photo} contentFit="cover" accessibilityLabel="Photo du vêtement" />
        ) : (
          <ActivityIndicator color={COLORS.accent} style={styles.photo} />
        )}
        <Text style={styles.hint}>Ces infos servent à composer tes tenues. Tu peux les corriger à tout moment.</Text>

        <Text style={styles.section}>Type</Text>
        <View style={styles.row}>
          {Object.entries(CATEGORY_NAMES).map(([value, label]) => (
            <Chip
              key={value}
              label={label}
              selected={tags.category === value}
              onPress={() => setTags((t) => ({ ...t, category: value }))}
            />
          ))}
        </View>

        <Text style={styles.section}>Couleur principale</Text>
        <View style={styles.row}>
          {WARDROBE_COLORS.map((color) => (
            <Chip
              key={color}
              label={colorName(color)}
              selected={tags.color === color}
              onPress={() => setTags((t) => ({ ...t, color }))}
              leading={<View style={[styles.swatch, { backgroundColor: swatch(color) }]} />}
            />
          ))}
        </View>

        <Text style={styles.section}>Style (facultatif)</Text>
        <View style={styles.row}>
          {Object.entries(STYLE_NAMES).map(([value, label]) => (
            <Chip
              key={value}
              label={label}
              selected={tags.style === value}
              onPress={() => setTags((t) => ({ ...t, style: t.style === value ? null : value }))}
            />
          ))}
        </View>

        {editingId !== null && (
          <Pressable style={styles.remove} onPress={remove} accessibilityRole="button">
            <Trash2 size={16} color={COLORS.danger} strokeWidth={2.2} />
            <Text style={styles.removeText}>Retirer du dressing</Text>
          </Pressable>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.save, (pressed || saving) && styles.pressed]}
          onPress={save}
          disabled={saving || !photo}
          accessibilityRole="button">
          {saving ? <ActivityIndicator color={COLORS.onButton} /> : <Text style={styles.saveText}>Enregistrer</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  content: { padding: 24, gap: 10 },
  title: { fontFamily: FONTS.display, fontSize: 28, color: COLORS.accent },
  photo: { width: 150, height: 200, borderRadius: RADIUS.tile, backgroundColor: COLORS.glass, alignSelf: 'center', marginTop: 6 },
  hint: { fontSize: 14, lineHeight: 20, fontFamily: FONTS.regular, color: COLORS.textMuted, textAlign: 'center' },
  section: { fontSize: 15, fontFamily: FONTS.extrabold, color: COLORS.text, marginTop: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  remove: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24, height: 44 },
  removeText: { color: COLORS.danger, fontSize: 15, fontFamily: FONTS.semibold },
  footer: { padding: 20 },
  save: { ...BUTTON, height: 56, justifyContent: 'center', alignItems: 'center' },
  saveText: { color: COLORS.onButton, fontSize: 17, fontFamily: FONTS.extrabold },
  pressed: { opacity: 0.85 },
});
