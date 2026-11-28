import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { setStatusBarStyle } from 'expo-status-bar';
import { Image } from 'expo-image';
import { Forward, Heart, Info, RotateCcw, Sparkles, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { FONTS } from '@/constants/theme';
import { api, mediaUrl, type Product, type SwipeAction } from '@/lib/api';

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

function ActionButton({
  label,
  onPress,
  children,
  size = 54,
  disabled = false,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
  size?: number;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.actionButton,
        { width: size, height: size, borderRadius: size / 2 },
        primary && styles.primaryAction,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      {children}
    </Pressable>
  );
}

export function SwipeDeck() {
  const { queue, status, canUndo, swipe, undo, reset, retry } = useFeed();
  const card = useRef<TinderSwipeCardHandle>(null);
  const [justLiked, setJustLiked] = useState<Product | null>(null);
  const current = queue[0];

  usePreferencesSync(reset);
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('dark');
      return () => setStatusBarStyle('light');
    }, []),
  );

  useEffect(() => {
    if (!justLiked) return;
    const timer = setTimeout(() => setJustLiked(null), 4000);
    return () => clearTimeout(timer);
  }, [justLiked]);

  const onSwiped = useCallback((action: SwipeAction) => {
    if (!current) return;
    Haptics.impactAsync(action === 'dislike' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
    swipe(current, action);
    setJustLiked(action === 'dislike' ? null : current);
  }, [current, swipe]);

  const undoLast = async () => {
    setJustLiked(null);
    await undo();
  };

  const next = queue[1];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>{STRINGS.appName}</Text>
          <Text style={styles.subtitle}>TROUVE TA PROCHAINE PIÈCE</Text>
        </View>
      </View>

      <View style={styles.deckArea}>
        {status === 'loading' && !current && <ActivityIndicator size="large" color={INK} style={styles.loader} />}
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
        {queue[2] && (
          <View pointerEvents="none" style={[styles.nextCard, styles.nextCardSecond]}>
            <Image source={mediaUrl(queue[2].image_url)} style={styles.peekPhoto} contentFit="cover" contentPosition="top" />
          </View>
        )}
        {next && (
          <View pointerEvents="none" style={[styles.nextCard, styles.nextCardFirst]}>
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
        {current && (
          <Pressable style={styles.detailsHint} onPress={() => router.push(`/product/${current.id}`)} accessibilityRole="button">
            <Info size={13} color={PAPER} strokeWidth={2} />
            <Text style={styles.detailsHintText}>DÉTAILS</Text>
          </Pressable>
        )}
        {justLiked && (
          <Pressable
            style={({ pressed }) => [styles.sendPill, pressed && styles.pressed]}
            onPress={() => {
              router.push(`/send/${justLiked.id}`);
              setJustLiked(null);
            }}
            accessibilityRole="button">
            <Forward size={16} color={PAPER} />
            <Text style={styles.sendPillText} numberOfLines={1}>{`Envoyer ${justLiked.brand} à un ami`}</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.actions}>
        <ActionButton label="Envoyer à un ami" size={42} onPress={() => current && router.push(`/send/${current.id}`)} disabled={!current}>
          <Forward size={18} color={INK} strokeWidth={1.9} />
        </ActionButton>
        <ActionButton label={STRINGS.undo} size={46} onPress={undoLast} disabled={!canUndo}>
          <RotateCcw size={19} color={INK} strokeWidth={1.9} />
        </ActionButton>
        <ActionButton label={STRINGS.dislike} size={60} onPress={() => card.current?.swipe('dislike')} disabled={!current} primary>
          <X size={27} color={PAPER} strokeWidth={2.1} />
        </ActionButton>
        <ActionButton label={STRINGS.like} size={60} onPress={() => card.current?.swipe('like')} disabled={!current} primary>
          <Heart size={27} color={PAPER} fill={PAPER} strokeWidth={1.7} />
        </ActionButton>
      </View>
      <Text style={styles.gestureHint}>GLISSE À GAUCHE OU À DROITE</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: PAPER, paddingHorizontal: 15 },
  header: { height: 58, flexDirection: 'row', alignItems: 'center' },
  logo: { color: INK, fontFamily: FONTS.display, fontSize: 20, letterSpacing: -0.5 },
  subtitle: { marginTop: 1, color: MUTED, fontFamily: FONTS.semibold, fontSize: 8, letterSpacing: 1.2 },
  deckArea: { flex: 1, minHeight: 0, marginTop: 6, marginBottom: 10 },
  nextCard: { position: 'absolute', top: 0, bottom: 7, left: 8, right: 8, borderRadius: 22, backgroundColor: '#E4E1DD', overflow: 'hidden' },
  nextCardFirst: { transform: [{ scale: 0.975 }], opacity: 0.8 },
  nextCardSecond: { top: 8, transform: [{ scale: 0.95 }], opacity: 0.55 },
  peekPhoto: { flex: 1, backgroundColor: '#E8E6E2' },
  loader: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 28 },
  emptyText: { color: MUTED, fontFamily: FONTS.medium, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  retry: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 22, backgroundColor: INK },
  retryText: { color: PAPER, fontFamily: FONTS.bold, fontSize: 13 },
  detailsHint: { position: 'absolute', right: 15, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.36)' },
  detailsHintText: { color: PAPER, fontFamily: FONTS.bold, fontSize: 9, letterSpacing: 1 },
  actions: { height: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  actionButton: { alignItems: 'center', justifyContent: 'center', backgroundColor: PAPER, borderWidth: 1, borderColor: '#EAEAEA', shadowColor: '#000000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6, elevation: 3 },
  primaryAction: { backgroundColor: INK, borderColor: INK },
  gestureHint: { height: 18, textAlign: 'center', color: '#999999', fontFamily: FONTS.semibold, fontSize: 8, letterSpacing: 1.5 },
  sendPill: { position: 'absolute', alignSelf: 'center', bottom: 11, maxWidth: '86%', minHeight: 40, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 20, backgroundColor: INK },
  sendPillText: { color: PAPER, fontFamily: FONTS.bold, fontSize: 12 },
  disabled: { opacity: 0.32 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.95 }] },
});
