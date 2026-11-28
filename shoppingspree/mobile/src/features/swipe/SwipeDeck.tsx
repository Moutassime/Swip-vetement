import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { setStatusBarStyle } from 'expo-status-bar';
import {
  CloudOff,
  Forward,
  Heart,
  RotateCw,
  Sparkles,
  Star,
  Undo2,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, RAIL_BUTTON } from '@/constants/theme';
import { api, type Product } from '@/lib/api';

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
  const { queue, status, canUndo, swipe, undo, reset, retry } = useFeed();
  // Just liked: offer to send it to a friend for a few seconds.
  const [justLiked, setJustLiked] = useState<Product | null>(null);
  useEffect(() => {
    if (!justLiked) return;
    const timer = setTimeout(() => setJustLiked(null), 4000);
    return () => clearTimeout(timer);
  }, [justLiked]);
  const topCard = useRef<SwipeCardHandle>(null);
  // White page: dark status bar here, light again on the other (black) tabs.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('dark');
      return () => setStatusBarStyle('light');
    }, []),
  );
  usePreferencesSync(reset);
  const current = queue[0];
  // Behind first so the top card is drawn last; stable keys keep each card's instance.
  const visible = queue.slice(0, 2).reverse();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.deck}>
        {status === 'loading' && <ActivityIndicator size="large" color={INK} />}
        {status === 'error' && (
          <View style={styles.center}>
            <CloudOff size={40} color={MUTED} strokeWidth={1.6} />
            <Text style={styles.message}>{STRINGS.apiError}</Text>
            <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
              <RotateCw size={16} color={PAPER} strokeWidth={2.4} />
              <Text style={styles.retryText}>{STRINGS.retry}</Text>
            </Pressable>
          </View>
        )}
        {status === 'ready' && !current && (
          <View style={styles.center}>
            <Sparkles size={40} color={MUTED} strokeWidth={1.6} />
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
              onSwiped={(action) => {
                swipe(product, action);
                setJustLiked(action === 'dislike' ? null : product);
              }}
              onOpen={() => router.push(`/product/${product.id}`)}
            />
          );
        })}

        {justLiked && (
          <Pressable
            style={({ pressed }) => [styles.sendPill, pressed && { opacity: 0.85 }]}
            onPress={() => {
              router.push(`/send/${justLiked.id}`);
              setJustLiked(null);
            }}
            accessibilityRole="button">
            <Text style={styles.sendPillText} numberOfLines={1}>{`Envoyer ${justLiked.brand} à un ami →`}</Text>
          </Pressable>
        )}

        <View style={styles.brand} pointerEvents="none">
          <Text style={styles.logo}>{STRINGS.appName}</Text>
        </View>

        {/* Action rail: stays put while the card flies away. */}
        <View style={styles.rail}>
          <Pressable
            style={({ pressed }) => [styles.railButton, !current && styles.disabled, pressed && styles.pressed]}
            onPress={() => topCard.current?.swipe('like')}
            disabled={!current}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.like}>
            <Heart size={24} color={PAPER} fill={PAPER} strokeWidth={2} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.railButton, !current && styles.disabled, pressed && styles.pressed]}
            onPress={() => topCard.current?.swipe('superlike')}
            disabled={!current}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.superlike}>
            <Star size={24} color={PAPER} fill={PAPER} strokeWidth={2} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.railButton, !current && styles.disabled, pressed && styles.pressed]}
            onPress={() => topCard.current?.swipe('dislike')}
            disabled={!current}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.dislike}>
            <X size={26} color={PAPER} strokeWidth={2.8} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.railButton, !current && styles.disabled, pressed && styles.pressed]}
            onPress={() => current && router.push(`/send/${current.id}`)}
            disabled={!current}
            accessibilityRole="button"
            accessibilityLabel="Partager">
            <Forward size={24} color={PAPER} fill={PAPER} strokeWidth={2} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.railButton, !canUndo && styles.disabled, pressed && styles.pressed]}
            onPress={undo}
            disabled={!canUndo}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.undo}>
            <Undo2 size={22} color={PAPER} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const PAPER = '#FFFFFF';
const INK = '#0B0B0B';
const MUTED = '#555555';

const styles = StyleSheet.create({
  sendPill: {
    ...BUTTON,
    position: 'absolute',
    alignSelf: 'center',
    top: 70,
    zIndex: 10,
    maxWidth: '85%',
    paddingHorizontal: 18,
    height: 42,
    justifyContent: 'center',
  },
  sendPillText: { color: COLORS.onButton, fontFamily: FONTS.bold, fontSize: 14 },
  // White page; the card sits inset on it, black round buttons float over the card.
  screen: { flex: 1, backgroundColor: PAPER },
  deck: { flex: 1, minHeight: 0, margin: 10, justifyContent: 'center' },
  brand: {
    position: 'absolute',
    left: 16,
    top: 14,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
  },
  logo: { fontFamily: FONTS.display, fontSize: 17, letterSpacing: -0.3, color: COLORS.text },
  rail: { position: 'absolute', right: 16, bottom: 20, gap: 12 },
  railButton: {
    ...RAIL_BUTTON,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: INK,
    borderWidth: 2,
    borderColor: PAPER,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  disabled: { opacity: 0.35 },
  center: { alignItems: 'center', gap: 12, padding: 24 },
  message: { textAlign: 'center', fontSize: 15, lineHeight: 21, fontFamily: FONTS.medium, color: MUTED },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...BUTTON,
    backgroundColor: INK,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  retryText: { color: PAPER, fontFamily: FONTS.bold },
  pressed: { opacity: 0.88, transform: [{ scale: 0.96 }] },
});
