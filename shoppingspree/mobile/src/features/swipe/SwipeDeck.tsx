import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import {
  BarChart3,
  CloudOff,
  Heart,
  Menu,
  MessageCircle,
  RotateCw,
  Sparkles,
  Undo2,
  UserRound,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, GLASS_BUTTON, GRADIENTS, RADIUS, SCREEN } from '@/constants/theme';
import { api, isMockMode } from '@/lib/api';

import { SwipeCard, type SwipeCardHandle } from './SwipeCard';
import { useFeed } from './useFeed';

const ONBOARDING_SEEN_KEY = 'onboarding_seen';

const MENU: { label: string; icon: LucideIcon; href: '/(tabs)/likes' | '/(tabs)/chat' | '/(tabs)/profile' | '/(tabs)/business' }[] = [
  { label: 'Favoris', icon: Heart, href: '/(tabs)/likes' },
  { label: 'Chat', icon: MessageCircle, href: '/(tabs)/chat' },
  { label: 'Profil', icon: UserRound, href: '/(tabs)/profile' },
  { label: 'Stats', icon: BarChart3, href: '/(tabs)/business' },
];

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
  const topCard = useRef<SwipeCardHandle>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  usePreferencesSync(reset);
  const current = queue[0];
  // Behind first so the top card is drawn last; stable keys keep each card's instance.
  const visible = queue.slice(0, 2).reverse();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => setMenuOpen(!menuOpen)}
            accessibilityRole="button"
            accessibilityLabel={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
            {menuOpen ? (
              <X size={20} color={COLORS.text} strokeWidth={2.4} />
            ) : (
              <Menu size={20} color={COLORS.text} strokeWidth={2.4} />
            )}
          </Pressable>
          <Text style={styles.logo} accessibilityRole="header">
            shopping<Text style={styles.logoDot}>.</Text>spree
          </Text>
          <Pressable
            onPress={undo}
            disabled={!canUndo}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.undo}
            style={({ pressed }) => [styles.iconButton, !canUndo && styles.disabled, pressed && styles.pressed]}>
            <Undo2 size={20} color={COLORS.text} strokeWidth={2.2} />
          </Pressable>
        </View>
        {status === 'ready' && isMockMode() && (
          <View style={styles.mockRow}>
            <WifiOff size={13} color={COLORS.danger} strokeWidth={2.2} />
            <Text style={styles.mock}>{STRINGS.mockBanner}</Text>
          </View>
        )}
        {menuOpen && (
          <View style={styles.menu}>
            {MENU.map(({ label, icon: Icon, href }) => (
              <Pressable
                key={href}
                onPress={() => {
                  setMenuOpen(false);
                  router.push(href);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}>
                <View style={styles.menuIcon}>
                  <Icon size={16} color={COLORS.text} strokeWidth={2.4} />
                </View>
                <Text style={styles.menuText}>{label}</Text>
              </Pressable>
            ))}
          </View>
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
      <View style={styles.hints}>
        <Pressable
          onPress={() => topCard.current?.swipe('dislike')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.dislike}
          hitSlop={12}>
          <Text style={styles.hint}>
            <Text style={styles.hintNo}>←</Text>  pas pour moi
          </Text>
        </Pressable>
        <Pressable
          onPress={() => topCard.current?.swipe('like')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.like}
          hitSlop={12}>
          <Text style={styles.hint}>
            j’adore  <Text style={styles.hintYes}>→</Text>
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  header: { paddingHorizontal: 16, paddingTop: 6, gap: 4, zIndex: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconButton: { ...GLASS_BUTTON, width: 44, height: 44, borderRadius: 14 },
  disabled: { opacity: 0.35 },
  logo: { fontFamily: FONTS.extrabold, fontSize: 22, color: COLORS.text, letterSpacing: -0.6 },
  logoDot: { color: COLORS.pink },
  menu: { position: 'absolute', top: 54, left: 16, gap: 8 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 6,
    paddingRight: 18,
    height: 44,
    borderRadius: RADIUS.pill,
    backgroundColor: '#24133A',
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  menuIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    experimental_backgroundImage: GRADIENTS.icon,
  },
  menuText: { color: COLORS.text, fontSize: 15, fontFamily: FONTS.semibold },
  mockRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mock: { fontSize: 12, fontFamily: FONTS.semibold, color: COLORS.danger },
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
  hints: { flexDirection: 'row', justifyContent: 'center', gap: 48, paddingTop: 6, paddingBottom: 18 },
  hint: { color: COLORS.textMuted, fontSize: 13, fontFamily: FONTS.medium },
  hintNo: { color: COLORS.dislike },
  hintYes: { color: COLORS.like },
  pressed: { opacity: 0.88, transform: [{ scale: 0.96 }] },
});
