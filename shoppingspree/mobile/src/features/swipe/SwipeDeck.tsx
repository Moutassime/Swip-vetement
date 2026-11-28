import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { setStatusBarStyle } from 'expo-status-bar';
import { Image } from 'expo-image';
import { RotateCcw, Sparkles } from 'lucide-react-native';
import { useCallback, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { FONTS } from '@/constants/theme';
import { api, mediaUrl, type SwipeAction } from '@/lib/api';

import { TinderSwipeCard, type TinderSwipeCardHandle } from './TinderSwipeCard';
import { useFeed } from './useFeed';

const ONBOARDING_SEEN_KEY = 'onboarding_seen';
const PAPER = '#FFFFFF';
const INK = '#0B0B0B';
const MUTED = '#777777';

function usePreferencesSync(onChange: () => void) {
  const lastSeen = useRef<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      api.preferences()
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
  const { queue, status, canUndo, swipe, undo, reset, retry } = useFeed();
  const card = useRef<TinderSwipeCardHandle>(null);
  const current = queue[0];

  usePreferencesSync(reset);
  // Full-screen photo: light status bar over it.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
    }, []),
  );

  const onSwiped = useCallback((action: SwipeAction) => {
    if (!current) return;
    Haptics.impactAsync(action === 'dislike' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
    swipe(current, action);
  }, [current, swipe]);

  const next = queue[1];

  return (
    <View style={styles.screen}>
      {/* Short-video format: one full-screen card, no buttons. Swipe to vote, tap for details. */}
      <View style={styles.deckArea}>
        {status === 'loading' && !current && <ActivityIndicator size="large" color={PAPER} style={styles.loader} />}
        {status === 'error' && !current && (
          <View style={styles.empty}>
            <Sparkles size={36} color={MUTED} strokeWidth={1.5} />
            <Text style={styles.emptyText}>{STRINGS.apiError}</Text>
            <Pressable onPress={retry} style={styles.retry} accessibilityRole="button">
              <Text style={styles.retryText}>{STRINGS.retry}</Text>
            </Pressable>
          </View>
        )}
        {status === 'ready' && !current && (
          <View style={styles.empty}>
            <Sparkles size={36} color={MUTED} strokeWidth={1.5} />
            <Text style={styles.emptyText}>{STRINGS.emptyFeed}</Text>
          </View>
        )}
        {/* Next card waits full-size underneath, so a swipe reveals it as it is. */}
        {next && (
          <View pointerEvents="none" style={styles.nextCard}>
            <Image source={mediaUrl(next.image_url)} style={styles.peekPhoto} contentFit="cover" contentPosition="top" />
          </View>
        )}
        {current && (
          <TinderSwipeCard
            key={current.id}
            ref={card}
            product={current}
            onSwiped={onSwiped}
            onOpen={() => router.push(`/product/${current.id}`)}
          />
        )}
      </View>
      <SafeAreaView edges={['top']} style={styles.overlay} pointerEvents="box-none">
        <Text style={styles.logo}>{STRINGS.appName}</Text>
        {canUndo && (
          <Pressable onPress={undo} style={styles.undo} accessibilityRole="button" accessibilityLabel={STRINGS.undo} hitSlop={10}>
            <RotateCcw size={18} color={PAPER} strokeWidth={2.2} />
          </Pressable>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: INK },
  deckArea: { flex: 1 },
  nextCard: { ...StyleSheet.absoluteFill, backgroundColor: '#1A1A1A' },
  peekPhoto: { flex: 1, backgroundColor: '#E8E6E2' },
  loader: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 28 },
  emptyText: { color: MUTED, fontFamily: FONTS.medium, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  retry: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 22, backgroundColor: PAPER },
  retryText: { color: INK, fontFamily: FONTS.bold, fontSize: 13 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  logo: {
    color: PAPER,
    fontFamily: FONTS.display,
    fontSize: 20,
    letterSpacing: -0.5,
    paddingVertical: 10,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowRadius: 8,
  },
  undo: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
});
