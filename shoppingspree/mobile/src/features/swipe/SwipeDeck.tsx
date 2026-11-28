import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import {
  CloudOff,
  Heart,
  Menu,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS, GRADIENTS, RADIUS } from '@/constants/theme';
import { api } from '@/lib/api';

import { SwipeCard, type SwipeCardHandle } from './SwipeCard';
import { SwipeEmojis } from './SwipeEmojis';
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

type MenuItem = { label: string; Icon: LucideIcon; onPress: () => void; disabled?: boolean };

function MenuButton({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.menuWrap}>
      <Pressable
        style={styles.menuButton}
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel="Menu"
        accessibilityState={{ expanded: open }}>
        <Menu size={22} color={COLORS.text} strokeWidth={2.2} />
      </Pressable>
      {open && (
        <View style={styles.menuList}>
          {items.map(({ label, Icon, onPress, disabled }) => (
            <Pressable
              key={label}
              style={[styles.menuItem, disabled && styles.disabled]}
              disabled={disabled}
              onPress={() => {
                setOpen(false);
                onPress();
              }}
              accessibilityRole="button">
              <View style={styles.menuIcon}>
                <Icon size={20} color="#FFFFFF" strokeWidth={2} />
              </View>
              <Text style={styles.menuLabel}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export function SwipeDeck() {
  const { queue, status, canUndo, swipe, undo, reset, retry } = useFeed();
  const topCard = useRef<SwipeCardHandle>(null);
  const dragX = useSharedValue(0);
  usePreferencesSync(reset);
  const current = queue[0];

  const menu: MenuItem[] = [
    { label: STRINGS.tabLikes, Icon: Heart, onPress: () => router.push('/likes') },
    { label: STRINGS.tabStylist, Icon: Sparkles, onPress: () => router.push('/stylist') },
    { label: STRINGS.preferences, Icon: SlidersHorizontal, onPress: () => router.push('/onboarding') },
    { label: STRINGS.undo, Icon: Undo2, onPress: undo, disabled: !canUndo },
  ];

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.deck}>
        <SwipeEmojis dragX={dragX} />
        {status === 'loading' && <ActivityIndicator size="large" color={COLORS.yellow} />}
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
        {current && (
          <View style={styles.cardFrame}>
            <SwipeCard
              key={current.id}
              ref={topCard}
              product={current}
              isTop
              dragX={dragX}
              onSwiped={(action) => swipe(current, action)}
              onOpen={() => router.push(`/product/${current.id}`)}
            />
          </View>
        )}
      </View>
      <MenuButton items={menu} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background, experimental_backgroundImage: GRADIENTS.screen },
  deck: { flex: 1, marginHorizontal: 16, marginTop: 72, marginBottom: 16, justifyContent: 'center' },
  // Catalogue photos are 3:4 portraits: same ratio = whole garment visible, no crop.
  cardFrame: { width: '100%', aspectRatio: 3 / 4, maxHeight: '100%', alignSelf: 'center' },
  center: { alignItems: 'center', gap: 12, padding: 24 },
  message: { textAlign: 'center', fontSize: 15, lineHeight: 21, color: COLORS.textMuted },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  menuWrap: { position: 'absolute', top: 12, left: 20, gap: 10, zIndex: 10 },
  menuButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  menuList: { gap: 10, alignItems: 'flex-start' },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 52,
    paddingLeft: 6,
    paddingRight: 20,
    borderRadius: 26,
    backgroundColor: 'rgba(28,11,69,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    experimental_backgroundImage: GRADIENTS.instagram,
  },
  menuLabel: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.45 },
});
