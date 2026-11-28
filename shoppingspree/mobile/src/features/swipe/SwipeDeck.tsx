import { useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';
import { tagLabel } from '@/lib/format';

import { ProductCardContent } from './ProductCardContent';
import { SwipeCard, type SwipeCardHandle } from './SwipeCard';
import { useFeed } from './useFeed';

export function SwipeDeck() {
  const { queue, taste, status, swipe, retry } = useFeed();
  const topCard = useRef<SwipeCardHandle>(null);
  const [current, next] = queue;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Text style={styles.logo}>{STRINGS.appName}</Text>
      <View style={styles.taste} accessibilityLiveRegion="polite">
        <Text style={styles.tasteText} numberOfLines={1}>
          {taste.length > 0
            ? `${STRINGS.tasteLabel} : ${taste.map(tagLabel).join(' · ')}`
            : STRINGS.tasteEmpty}
        </Text>
      </View>

      <View style={styles.deck}>
        {status === 'loading' && <ActivityIndicator size="large" color={COLORS.accent} />}
        {status === 'error' && (
          <View style={styles.center}>
            <Text style={styles.message}>{STRINGS.apiError}</Text>
            <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
              <Text style={styles.retryText}>{STRINGS.retry}</Text>
            </Pressable>
          </View>
        )}
        {status === 'ready' && !current && <Text style={styles.message}>{STRINGS.emptyFeed}</Text>}
        {next && (
          <View style={[StyleSheet.absoluteFill, styles.behind]}>
            <ProductCardContent product={next} />
          </View>
        )}
        {current && (
          <SwipeCard
            key={current.id}
            ref={topCard}
            product={current}
            onSwiped={(action) => swipe(current, action)}
          />
        )}
      </View>

      <View style={styles.buttons}>
        <Pressable
          style={[styles.button, { borderColor: COLORS.dislike }]}
          onPress={() => topCard.current?.swipe('dislike')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.dislike}>
          <Text style={[styles.buttonIcon, { color: COLORS.dislike }]}>✕</Text>
        </Pressable>
        <Pressable
          style={[styles.button, { borderColor: COLORS.like }]}
          onPress={() => topCard.current?.swipe('like')}
          disabled={!current}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.like}>
          <Text style={[styles.buttonIcon, { color: COLORS.like }]}>♥</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  logo: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.accent,
    letterSpacing: -0.5,
    marginTop: 4,
  },
  taste: {
    alignSelf: 'center',
    marginTop: 8,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tasteText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  deck: { flex: 1, margin: 16, justifyContent: 'center', alignItems: 'center' },
  behind: { transform: [{ scale: 0.95 }, { translateY: 14 }], opacity: 0.9 },
  center: { alignItems: 'center', gap: 12, padding: 24 },
  message: { textAlign: 'center', fontSize: 16, color: COLORS.textSecondary },
  retry: { backgroundColor: COLORS.accent, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999 },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: 40, paddingBottom: 20 },
  button: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
  },
  buttonIcon: { fontSize: 30, fontWeight: '700' },
});
