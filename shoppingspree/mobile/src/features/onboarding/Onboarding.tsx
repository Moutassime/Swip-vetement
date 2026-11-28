import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS, RADIUS } from '@/constants/theme';
import { api, type Preferences } from '@/lib/api';

const GENDERS: { value: Preferences['gender']; label: string }[] = [
  { value: 'Women', label: STRINGS.genderWomen },
  { value: 'Men', label: STRINGS.genderMen },
  { value: null, label: STRINGS.genderAll },
];
const CATEGORIES: { value: string; label: string }[] = [
  { value: 'Topwear', label: 'Hauts' },
  { value: 'Bottomwear', label: 'Bas' },
  { value: 'Dress', label: 'Robes' },
  { value: 'Shoes', label: 'Chaussures' },
  { value: 'Sandal', label: 'Sandales' },
  { value: 'Bags', label: 'Sacs' },
  { value: 'Watches', label: 'Montres' },
  { value: 'Eyewear', label: 'Lunettes' },
  { value: 'Headwear', label: 'Casquettes' },
];
const BUDGETS: { value: number | null; label: string }[] = [
  { value: 50, label: '50 €' },
  { value: 100, label: '100 €' },
  { value: 200, label: '200 €' },
  { value: null, label: STRINGS.budgetAny },
];

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.chip, selected && styles.chipSelected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}>
      {selected && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

/** Gender, categories and budget: hard filters on the feed, editable any time. */
export function Onboarding() {
  const [prefs, setPrefs] = useState<Preferences>({ gender: null, budget_max: null, categories: [] });

  useEffect(() => {
    api.preferences().then(({ onboarded: _, ...current }) => setPrefs(current), () => undefined);
  }, []);

  const toggleCategory = (value: string) =>
    setPrefs((p) => ({
      ...p,
      categories: p.categories.includes(value)
        ? p.categories.filter((c) => c !== value)
        : [...p.categories, value],
    }));

  const save = async () => {
    await api.savePreferences(prefs).catch(() => undefined);
    router.back();
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{STRINGS.onboardingTitle}</Text>
        <Text style={styles.subtitle}>{STRINGS.onboardingSubtitle}</Text>

        <Text style={styles.section}>{STRINGS.onboardingGender}</Text>
        <View style={styles.row}>
          {GENDERS.map((g) => (
            <Chip
              key={g.label}
              label={g.label}
              selected={prefs.gender === g.value}
              onPress={() => setPrefs((p) => ({ ...p, gender: g.value }))}
            />
          ))}
        </View>

        <Text style={styles.section}>{STRINGS.onboardingCategories}</Text>
        <View style={styles.row}>
          {CATEGORIES.map((c) => (
            <Chip
              key={c.value}
              label={c.label}
              selected={prefs.categories.includes(c.value)}
              onPress={() => toggleCategory(c.value)}
            />
          ))}
        </View>

        <Text style={styles.section}>{STRINGS.onboardingBudget}</Text>
        <View style={styles.row}>
          {BUDGETS.map((b) => (
            <Chip
              key={b.label}
              label={b.label}
              selected={prefs.budget_max === b.value}
              onPress={() => setPrefs((p) => ({ ...p, budget_max: b.value }))}
            />
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Pressable style={styles.save} onPress={save} accessibilityRole="button">
          <Text style={styles.saveText}>{STRINGS.save}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 24, gap: 10 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.text, letterSpacing: -0.8 },
  subtitle: { fontSize: 15, color: COLORS.textMuted, marginBottom: 8 },
  section: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginTop: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: { backgroundColor: COLORS.text, borderColor: COLORS.text },
  chipText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  chipTextSelected: { color: '#FFFFFF' },
  footer: { padding: 20 },
  save: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.pill,
    paddingVertical: 17,
    alignItems: 'center',
  },
  saveText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
});
