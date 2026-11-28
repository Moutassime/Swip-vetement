import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { BarChart3, Minus, MousePointerClick, Plus, TrendingUp } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { COLORS, FONTS, PAGE_TITLE, RADIUS, SCREEN } from '@/constants/theme';
import { api, type BusinessStats } from '@/lib/api';
import { formatPrice } from '@/lib/format';

const clamp = (value: number) => Math.min(0.2, Math.max(0, Number(value.toFixed(2))));

function Assumption({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <View style={styles.assumption}>
      <Text style={styles.assumptionLabel}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable
          style={styles.stepButton}
          onPress={() => onChange(clamp(value - 0.01))}
          accessibilityRole="button"
          accessibilityLabel={`Diminuer ${label}`}>
          <Minus size={15} color={COLORS.text} strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.rate}>{Math.round(value * 100)} %</Text>
        <Pressable
          style={styles.stepButton}
          onPress={() => onChange(clamp(value + 0.01))}
          accessibilityRole="button"
          accessibilityLabel={`Augmenter ${label}`}>
          <Plus size={15} color={COLORS.text} strokeWidth={2.5} />
        </Pressable>
      </View>
    </View>
  );
}

export function BusinessDashboard() {
  const [conversion, setConversion] = useState(0.03);
  const [commission, setCommission] = useState(0.05);
  const [stats, setStats] = useState<BusinessStats | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setStats(null);
    setFailed(false);
    api.businessStats(conversion, commission).then(setStats, () => setFailed(true));
  }, [conversion, commission]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <BackButton />
          <Text style={styles.eyebrow}>SHOPPING SPREE · BUSINESS</Text>
          <Text style={styles.title}>La valeur des clics</Text>
          <Text style={styles.subtitle}>Un aperçu du potentiel d’affiliation de la sélection.</Text>
        </View>

        {failed ? (
          <Text style={styles.feedback}>Impossible de charger les statistiques. Réessaie quand le serveur est disponible.</Text>
        ) : stats === null ? (
          <ActivityIndicator style={styles.loader} color={COLORS.accent} />
        ) : (
          <>
            <View style={styles.hero}>
              <View style={styles.heroLabel}>
                <TrendingUp size={17} color={COLORS.like} strokeWidth={2.3} />
                <Text style={styles.heroCaption}>Estimation · simulation</Text>
              </View>
              <Text style={styles.revenue}>{formatPrice(stats.estimated_revenue, 'EUR')}</Text>
              <Text style={styles.heroNote}>Revenu estimé, pas un revenu réel.</Text>
              <View style={styles.divider} />
              <View style={styles.kpiRow}>
                <View style={styles.kpi}>
                  <Text style={styles.kpiValue}>{stats.clicks}</Text>
                  <Text style={styles.kpiLabel}>clics marchands</Text>
                </View>
                <View style={styles.kpi}>
                  <Text style={styles.kpiValue}>{formatPrice(stats.average_product_price, 'EUR')}</Text>
                  <Text style={styles.kpiLabel}>prix moyen catalogue</Text>
                </View>
              </View>
            </View>

            <View style={styles.assumptionsCard}>
              <Text style={styles.sectionTitle}>Hypothèses modifiables</Text>
              <Text style={styles.assumptionsHint}>Les taux sont des exemples pour la démo.</Text>
              <Assumption label="Conversion" value={conversion} onChange={setConversion} />
              <Assumption label="Commission" value={commission} onChange={setCommission} />
              <Text style={styles.formula}>
                {`${stats.clicks} clics × ${Math.round(conversion * 100)} % × ${formatPrice(stats.average_product_price, 'EUR')} × ${Math.round(commission * 100)} %`}
              </Text>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <MousePointerClick size={18} color={COLORS.accent} strokeWidth={2.2} />
                <Text style={styles.sectionTitle}>Articles les plus consultés</Text>
              </View>
              {stats.top_clicked.length ? stats.top_clicked.map((item) => (
                <View key={item.product_id} style={styles.productRow}>
                  <Image source={item.image_url} style={styles.productImage} contentFit="cover" contentPosition="top" />
                  <View style={styles.productCopy}>
                    <Text style={styles.brand}>{item.brand}</Text>
                    <Text style={styles.productTitle} numberOfLines={2}>{item.title}</Text>
                  </View>
                  <Text style={styles.count}>{item.clicks}</Text>
                </View>
              )) : <Text style={styles.empty}>Les clics vers les boutiques apparaîtront ici.</Text>}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <BarChart3 size={18} color={COLORS.accent} strokeWidth={2.2} />
                <Text style={styles.sectionTitle}>Marques les plus aimées</Text>
              </View>
              {stats.top_brands.length ? stats.top_brands.map((item) => (
                <View key={item.brand} style={styles.brandRow}>
                  <Text style={styles.brandName}>{item.brand}</Text>
                  <Text style={styles.brandCount}>{item.likes} j’aime</Text>
                </View>
              )) : <Text style={styles.empty}>Les marques aimées apparaîtront après tes premiers swipes.</Text>}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 32, gap: 18 },
  header: { gap: 4, marginBottom: 2 },
  eyebrow: { color: COLORS.accent, fontSize: 10, fontFamily: FONTS.extrabold, letterSpacing: 1.6 },
  title: { ...PAGE_TITLE, fontSize: 30 },
  subtitle: { color: COLORS.textMuted, fontSize: 14, fontFamily: FONTS.regular, lineHeight: 20 },
  loader: { marginTop: 70 },
  feedback: { color: COLORS.danger, fontSize: 14, lineHeight: 20, fontFamily: FONTS.medium, marginTop: 24 },
  hero: { padding: 18, borderRadius: RADIUS.card, backgroundColor: COLORS.surface, gap: 8 },
  heroLabel: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  heroCaption: { color: COLORS.like, fontFamily: FONTS.bold, fontSize: 13 },
  revenue: { color: COLORS.text, fontSize: 38, fontFamily: FONTS.extrabold, letterSpacing: -1.2 },
  heroNote: { color: COLORS.textMuted, fontSize: 12, fontFamily: FONTS.medium },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 6 },
  kpiRow: { flexDirection: 'row', gap: 18 },
  kpi: { flex: 1, gap: 2 },
  kpiValue: { color: COLORS.text, fontSize: 17, fontFamily: FONTS.bold },
  kpiLabel: { color: COLORS.textMuted, fontSize: 11, fontFamily: FONTS.medium },
  assumptionsCard: { padding: 18, borderRadius: RADIUS.card, backgroundColor: COLORS.surface, gap: 12 },
  sectionTitle: { color: COLORS.text, fontSize: 16, fontFamily: FONTS.bold },
  assumptionsHint: { color: COLORS.textMuted, fontSize: 12, fontFamily: FONTS.regular },
  assumption: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  assumptionLabel: { color: COLORS.text, fontSize: 14, fontFamily: FONTS.semibold },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: COLORS.background },
  rate: { minWidth: 42, color: COLORS.accent, fontSize: 15, fontFamily: FONTS.bold, textAlign: 'center' },
  formula: { color: COLORS.textMuted, fontSize: 11, fontFamily: FONTS.medium, lineHeight: 16, marginTop: 2 },
  section: { padding: 18, borderRadius: RADIUS.card, backgroundColor: COLORS.surface, gap: 13 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  productImage: { width: 48, height: 60, borderRadius: 10, backgroundColor: COLORS.border },
  productCopy: { flex: 1, gap: 2 },
  brand: { color: COLORS.accent, fontSize: 10, fontFamily: FONTS.extrabold, letterSpacing: 1, textTransform: 'uppercase' },
  productTitle: { color: COLORS.text, fontSize: 13, lineHeight: 17, fontFamily: FONTS.semibold },
  count: { color: COLORS.text, fontSize: 15, fontFamily: FONTS.bold },
  empty: { color: COLORS.textMuted, fontSize: 13, lineHeight: 19, fontFamily: FONTS.regular },
  brandRow: { minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandName: { color: COLORS.text, fontSize: 14, fontFamily: FONTS.semibold },
  brandCount: { color: COLORS.textMuted, fontSize: 12, fontFamily: FONTS.medium },
});
