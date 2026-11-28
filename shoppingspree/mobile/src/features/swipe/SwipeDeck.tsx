import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import {
  CloudOff,
  Heart,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Undo2,
  WifiOff,
  X,
} from 'lucide-react-native';
import { useCallback, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS, RADIUS, SHADOW } from '@/constants/theme';
import { api, isMockMode } from '@/lib/api';
import { tagLabel } from '@/lib/format';

import { SwipeCard, type SwipeCardHandle } from './SwipeCard';
import { useFeed } from './useFeed';

function TasteBar({ taste }: { taste: string[] }) {
  return (
    <View style={styles.taste} accessibilityLiveRegion="polite">
      <View style={styles.tasteLabelRow}>
        <Sparkles size={14} color={COLORS.textMuted} strokeWidth={2.2} />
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
  const topCard = useRef<SwipeCardHandle>(null);
  usePreferencesSync(reset);
  const current = queue[0];
  // Behind first so the top card is drawn last; stable keys keep each card's instance.
  const visible = queue.slice(0, 2).reverse();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.logo}>{STRINGS.appName}</Text>
          <Pressable
            style={styles.iconButton}
            onPress={() => router.push('/onboarding')}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.preferences}>
            <SlidersHorizontal size={20} color={COLORS.text} strokeWidth={2.2} />
          </Pressable>
        </View>
        {status === 'ready' && isMockMode() && (
          <View style={styles.mockRow}>
            <WifiOff size={13} color={COLORS.dislike} strokeWidth={2.2} />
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
              <RotateCw size={16} color="#FFFFFF" strokeWidth={2.4} />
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
              ref={isTop ? topCard : undefined}
              product={product}
              isTop={isTop}
              onSwiped={(action) => swipe(product, action)}
              onOpen={() => router.push(`/product/${product.id}`)}
            />
          );
        })}
      </View>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.action, styles.actionSmall, pressed && styles.pressed]}
          onPress={undo}
          disabled={!canUndo}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.undo}>
          <Undo2 size={20} color={canUndo ? COLORS.text : COLORS.border} strokeWidth={2.4} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          onPress={() => topCard.current?.swipe('dislike')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.dislike}>
          <X size={30} color={COLORS.dislike} strokeWidth={2.6} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.action, styles.actionSmall, pressed && styles.pressed]}
          onPress={() => topCard.current?.swipe('superlike')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.superlike}>
          <Star size={22} color={COLORS.superlike} fill={COLORS.superlike} strokeWidth={2} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.action, styles.actionLike, pressed && styles.pressed]}
          onPress={() => topCard.current?.swipe('like')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.like}>
          <Heart size={28} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 4, gap: 2 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    boxShadow: SHADOW.button,
  },
  logo: { fontSize: 26, fontWeight: '900', color: COLORS.text, letterSpacing: -0.8 },
  mockRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mock: { fontSize: 12, fontWeight: '600', color: COLORS.dislike },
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
  tasteLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  tasteEmpty: { flexShrink: 1, fontSize: 13, color: COLORS.textMuted },
  chip: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,61,110,0.10)',
    overflow: 'hidden',
  },
  deck: { flex: 1, marginHorizontal: 16, marginTop: 14, marginBottom: 8, justifyContent: 'center' },
  center: { alignItems: 'center', gap: 12, padding: 24 },
  message: { textAlign: 'center', fontSize: 15, lineHeight: 21, color: COLORS.textMuted },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.text,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 18,
    paddingTop: 8,
    paddingBottom: 18,
  },
  action: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: SHADOW.button,
  },
  actionSmall: { width: 46, height: 46, borderRadius: 23 },
  actionLike: { backgroundColor: COLORS.accent },
  pressed: { transform: [{ scale: 0.92 }] },
});
