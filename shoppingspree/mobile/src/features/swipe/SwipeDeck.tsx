import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import {
  CloudOff,
  Heart,
  RotateCw,
  Sparkles,
  Star,
  Undo2,
  UserRound,
  WifiOff,
  X,
} from 'lucide-react-native';
import { useCallback, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glass } from '@/components/Glass';
import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, RADIUS, SCREEN } from '@/constants/theme';
import { api, isMockMode } from '@/lib/api';
import { tagLabel } from '@/lib/format';

import { SwipeCard, type SwipeCardHandle } from './SwipeCard';
import { useFeed } from './useFeed';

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

      <View style={styles.tasteRow} accessibilityLiveRegion="polite">
        <View style={styles.tasteLabel}>
          <Sparkles size={14} color={COLORS.accent} strokeWidth={2.2} />
          <Text style={styles.tasteLabelText}>{STRINGS.tasteLabel}</Text>
        </View>
        {taste.length ? (
          taste.map((tag) => <Text key={tag} style={styles.tasteChip}>{tagLabel(tag)}</Text>)
        ) : (
          <Text style={styles.tasteEmpty}>{STRINGS.tasteEmpty}</Text>
        )}
      </View>

      <View style={styles.deck}>
        {status === 'loading' && <ActivityIndicator size="large" color={COLORS.accent} />}
        {status === 'error' && (
          <View style={styles.center}>
            <CloudOff size={40} color={COLORS.textMuted} strokeWidth={1.6} />
            <Text style={styles.message}>{STRINGS.apiError}</Text>
            <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
              <RotateCw size={16} color={COLORS.onButton} strokeWidth={2.4} />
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
      <View style={styles.voteActions}>
        <Pressable
          style={({ pressed }) => [styles.voteButton, styles.passButton, pressed && styles.pressed]}
          onPress={() => topCard.current?.swipe('dislike')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.dislike}>
          <X size={25} color={COLORS.dislike} strokeWidth={2.8} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.voteButton, styles.superButton, pressed && styles.pressed]}
          onPress={() => topCard.current?.swipe('superlike')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.superlike}>
          <Star size={21} color={COLORS.accent} fill={COLORS.accent} strokeWidth={2} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.voteButton, styles.likeButton, pressed && styles.pressed]}
          onPress={() => topCard.current?.swipe('like')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.like}>
          <Heart size={27} color={COLORS.ink} fill={COLORS.ink} strokeWidth={2.2} />
        </Pressable>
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
  tasteRow: { minHeight: 32, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, paddingHorizontal: 22, paddingTop: 8 },
  tasteLabel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tasteLabelText: { color: COLORS.text, fontSize: 12, fontFamily: FONTS.bold },
  tasteChip: { color: COLORS.text, fontSize: 11, fontFamily: FONTS.semibold, paddingHorizontal: 9, paddingVertical: 4, borderRadius: RADIUS.pill, backgroundColor: COLORS.glass },
  tasteEmpty: { flexShrink: 1, color: COLORS.textMuted, fontSize: 12, fontFamily: FONTS.regular },
  deck: { flex: 1, minHeight: 0, marginHorizontal: 10, marginTop: 10, marginBottom: 7, justifyContent: 'center' },
  center: { alignItems: 'center', gap: 12, padding: 24 },
  message: { textAlign: 'center', fontSize: 15, lineHeight: 21, fontFamily: FONTS.medium, color: COLORS.textMuted },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...BUTTON,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  retryText: { color: COLORS.onButton, fontFamily: FONTS.bold },
  voteActions: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, paddingBottom: 10 },
  voteButton: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  passButton: { backgroundColor: 'rgba(255,61,110,0.12)' },
  superButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.glass },
  likeButton: { width: 62, height: 62, borderRadius: 31, backgroundColor: COLORS.like },
  pressed: { opacity: 0.88, transform: [{ scale: 0.96 }] },
});
