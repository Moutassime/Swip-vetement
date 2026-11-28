import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import {
  CloudOff,
  RotateCw,
  Sparkles,
  Undo2,
  UserRound,
  WifiOff,
} from 'lucide-react-native';
import { useCallback, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glass } from '@/components/Glass';
import { STRINGS } from '@/constants/strings';
import { COLORS, FONTS, GRADIENTS, RADIUS, SCREEN } from '@/constants/theme';
import { api, isMockMode } from '@/lib/api';
import { tagLabel } from '@/lib/format';

import { SwipeCard } from './SwipeCard';
import { useFeed } from './useFeed';

function TasteBar({ taste }: { taste: string[] }) {
  return (
    <View style={styles.taste} accessibilityLiveRegion="polite">
      <View style={styles.tasteLabelRow}>
        <Sparkles size={14} color={COLORS.accent} strokeWidth={2.2} />
        <Text style={styles.tasteLabel}>{STRINGS.tasteLabel}</Text>
      </View>
      {taste.length === 0 ? (
        <Text style={styles.tasteEmpty} numberOfLines={1}>
          {STRINGS.tasteEmpty}
        </Text>
      ) : (
        taste.map((tag) => (
          <Text key={tag} style={styles.chip} numberOfLines={1}>
            {tagLabel(tag)}
          </Text>
        ))
      )}
    </View>
  );
}

const ONBOARDING_SEEN_KEY = 'onboarding_seen';

/** First launch opens onboarding; coming back with new preferences restarts the feed. */
function usePreferencesSync(onChange: () => void) {
  const lastSeen = useRef<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      api
        .preferences()
        .then(async ({ onboarded, ...prefs }) => {
          const signature = JSON.stringify(prefs);
          if (lastSeen.current !== null && lastSeen.current !== signature) onChange();
          lastSeen.current = signature;
          if (!onboarded && !(await SecureStore.getItemAsync(ONBOARDING_SEEN_KEY))) {
            await SecureStore.setItemAsync(ONBOARDING_SEEN_KEY, '1');
            router.push('/onboarding');
          }
        })
        .catch(() => undefined);
    }, [onChange]),
  );
}

export function SwipeDeck() {
  const { queue, taste, status, canUndo, swipe, undo, reset, retry } = useFeed();
  usePreferencesSync(reset);
  const current = queue[0];
  // Behind first so the top card is drawn last; stable keys keep each card's instance.
  const visible = queue.slice(0, 2).reverse();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.logo}>{STRINGS.appName}</Text>
          <View style={styles.headerActions}>
            <Pressable
              onPress={undo}
              disabled={!canUndo}
              accessibilityRole="button"
              accessibilityLabel={STRINGS.undo}
              style={({ pressed }) => [!canUndo && styles.disabled, pressed && styles.pressed]}>
              <Glass style={styles.iconButton}>
                <Undo2 size={20} color={COLORS.text} strokeWidth={2.2} />
              </Glass>
            </Pressable>
            <Pressable
              onPress={() => router.push('/profile')}
              accessibilityRole="button"
              accessibilityLabel="Ouvrir mon profil"
              style={({ pressed }) => pressed && styles.pressed}>
              <Glass style={styles.iconButton}>
                <UserRound size={20} color={COLORS.text} strokeWidth={2.2} />
              </Glass>
            </Pressable>
          </View>
        </View>
        {status === 'ready' && isMockMode() && (
          <View style={styles.mockRow}>
            <WifiOff size={13} color={COLORS.danger} strokeWidth={2.2} />
            <Text style={styles.mock}>{STRINGS.mockBanner}</Text>
          </View>
        )}
      </View>
      <TasteBar taste={taste} />

      <View style={styles.deck}>
        {status === 'loading' && <ActivityIndicator size="large" color={COLORS.accent} />}
        {status === 'error' && (
          <View style={styles.center}>
            <CloudOff size={40} color={COLORS.textMuted} strokeWidth={1.6} />
            <Text style={styles.message}>{STRINGS.apiError}</Text>
            <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
              <RotateCw size={16} color={COLORS.text} strokeWidth={2.4} />
              <Text style={styles.retryText}>{STRINGS.retry}</Text>
            </Pressable>
          </View>
        )}
        {status === 'ready' && !current && (
          <View style={styles.center}>
            <Sparkles size={40} color={COLORS.textMuted} strokeWidth={1.6} />
            <Text style={styles.message}>{STRINGS.emptyFeed}</Text>
          </View>
        )}
        {visible.map((product) => {
          const isTop = product.id === current?.id;
          return (
            <SwipeCard
              key={product.id}
              product={product}
              isTop={isTop}
              onSwiped={(action) => swipe(product, action)}
              onOpen={() => router.push(`/product/${product.id}`)}
            />
          );
        })}
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  header: { paddingHorizontal: 20, paddingTop: 6, gap: 4 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', gap: 10 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  logo: {
    fontFamily: FONTS.display,
    fontSize: 28,
    color: COLORS.accent,
    textShadowColor: COLORS.purple,
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
  mockRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mock: { fontSize: 12, fontFamily: FONTS.semibold, color: COLORS.danger },
  taste: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 20,
    marginTop: 10,
    minHeight: 28,
  },
  tasteLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 2 },
  tasteLabel: { fontSize: 13, fontFamily: FONTS.bold, color: COLORS.text },
  tasteEmpty: { flexShrink: 1, fontSize: 13, fontFamily: FONTS.regular, color: COLORS.textMuted },
  chip: {
    fontSize: 12,
    fontFamily: FONTS.semibold,
    color: COLORS.text,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  deck: { flex: 1, marginHorizontal: 22, marginTop: 14, marginBottom: 18, justifyContent: 'center' },
  center: { alignItems: 'center', gap: 12, padding: 24 },
  message: { textAlign: 'center', fontSize: 15, lineHeight: 21, fontFamily: FONTS.medium, color: COLORS.textMuted },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    experimental_backgroundImage: GRADIENTS.button,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
  },
  retryText: { color: COLORS.text, fontFamily: FONTS.bold },
  pressed: { opacity: 0.88, transform: [{ scale: 0.96 }] },
});
