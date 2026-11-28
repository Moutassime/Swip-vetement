import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS, RADIUS, SHADOW } from '@/constants/theme';
import { isMockMode } from '@/lib/api';
import { tagLabel } from '@/lib/format';

import { SwipeCard, type SwipeCardHandle } from './SwipeCard';
import { useFeed } from './useFeed';

function TasteBar({ taste }: { taste: string[] }) {
  return (
    <View style={styles.taste} accessibilityLiveRegion="polite">
      <Text style={styles.tasteLabel}>{STRINGS.tasteLabel}</Text>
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

export function SwipeDeck() {
  const { queue, taste, status, swipe, retry } = useFeed();
  const topCard = useRef<SwipeCardHandle>(null);
  const current = queue[0];
  // Behind first so the top card is drawn last; stable keys keep each card's instance.
  const visible = queue.slice(0, 2).reverse();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.logo}>{STRINGS.appName}</Text>
        {status === 'ready' && isMockMode() && <Text style={styles.mock}>{STRINGS.mockBanner}</Text>}
      </View>
      <TasteBar taste={taste} />

      <View style={styles.deck}>
        {status === 'loading' && <ActivityIndicator size="large" color={COLORS.accent} />}
        {status === 'error' && (
          <View style={styles.center}>
            <Ionicons name="cloud-offline-outline" size={40} color={COLORS.textMuted} />
            <Text style={styles.message}>{STRINGS.apiError}</Text>
            <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
              <Text style={styles.retryText}>{STRINGS.retry}</Text>
            </Pressable>
          </View>
        )}
        {status === 'ready' && !current && (
          <View style={styles.center}>
            <Ionicons name="sparkles-outline" size={40} color={COLORS.textMuted} />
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
            />
          );
        })}
      </View>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          onPress={() => topCard.current?.swipe('dislike')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.dislike}>
          <Ionicons name="close" size={30} color={COLORS.dislike} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.action, styles.actionSmall, pressed && styles.pressed]}
          onPress={() => current && router.push(`/product/${current.id}`)}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.details}>
          <Ionicons name="information" size={22} color={COLORS.text} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.action, styles.actionLike, pressed && styles.pressed]}
          onPress={() => topCard.current?.swipe('like')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.like}>
          <Ionicons name="heart" size={30} color="#FFFFFF" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 4, gap: 2 },
  logo: { fontSize: 26, fontWeight: '900', color: COLORS.text, letterSpacing: -0.8 },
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
  tasteLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted, marginRight: 2 },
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
    gap: 22,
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
