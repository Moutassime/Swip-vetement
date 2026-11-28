import * as Haptics from 'expo-haptics';
import { useEffect, useImperativeHandle, type Ref } from 'react';
import { Star } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { STRINGS } from '@/constants/strings';
import { COLORS, SHADOW } from '@/constants/theme';
import type { Product, SwipeAction } from '@/lib/api';

import { ProductCardContent } from './ProductCardContent';

export type SwipeCardHandle = { swipe: (action: SwipeAction) => void };

type Props = {
  product: Product;
  /** Only the top card is draggable; the one behind waits, scaled down. */
  isTop: boolean;
  onSwiped: (action: SwipeAction) => void;
  onOpen: () => void;
  ref?: Ref<SwipeCardHandle>;
};

const SWIPE_VELOCITY = 800;
const BEHIND_SCALE = 0.94;

export function SwipeCard({ product, isTop, onSwiped, onOpen, ref }: Props) {
  const { width, height } = useWindowDimensions();
  const threshold = width * 0.28;
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(isTop ? 1 : BEHIND_SCALE);

  // Same instance moves from behind to top (stable key), so it grows instead of remounting.
  useEffect(() => {
    scale.set(withSpring(isTop ? 1 : BEHIND_SCALE, { damping: 18, stiffness: 180 }));
  }, [isTop, scale]);

  const finish = (action: SwipeAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSwiped(action);
  };

  const flyOut = (action: SwipeAction) => {
    'worklet';
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(finish, action);
    };
    if (action === 'superlike') {
      ty.set(withTiming(-height * 1.2, { duration: 260 }, done));
    } else {
      tx.set(withTiming((action === 'like' ? 1 : -1) * width * 1.5, { duration: 220 }, done));
    }
  };

  useImperativeHandle(ref, () => ({ swipe: (action) => flyOut(action) }));

  const pan = usePanGesture({
    enabled: isTop,
    onUpdate: (e) => {
      'worklet';
      tx.set(e.translationX);
      ty.set(e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      const vertical = -e.translationY > Math.abs(e.translationX);
      if (vertical && (-e.translationY > threshold || -e.velocityY > SWIPE_VELOCITY)) {
        flyOut('superlike');
      } else if (Math.abs(e.translationX) > threshold || Math.abs(e.velocityX) > SWIPE_VELOCITY) {
        flyOut(e.translationX > 0 ? 'like' : 'dislike');
      } else {
        tx.set(withSpring(0));
        ty.set(withSpring(0));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.get() },
      { translateY: ty.get() + interpolate(scale.get(), [BEHIND_SCALE, 1], [16, 0]) },
      { rotate: `${interpolate(tx.get(), [-width, 0, width], [-12, 0, 12])}deg` },
      { scale: scale.get() },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.get(), [0, threshold], [0, 1], Extrapolation.CLAMP),
  }));
  const nopeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.get(), [-threshold, 0], [1, 0], Extrapolation.CLAMP),
  }));
  const superStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-ty.get(), [threshold * 0.4, threshold], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.card, cardStyle]}
        pointerEvents={isTop ? 'auto' : 'none'}
        accessibilityElementsHidden={!isTop}>
        <Pressable
          style={styles.fill}
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityHint={STRINGS.details}>
          <ProductCardContent product={product} />
        </Pressable>
        <Animated.View style={[styles.stamp, styles.likeStamp, likeStyle]}>
          <Text style={[styles.stampText, { color: COLORS.like }]}>{STRINGS.stampLike}</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.nopeStamp, nopeStyle]}>
          <Text style={[styles.stampText, { color: COLORS.dislike }]}>{STRINGS.stampNope}</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.superStamp, superStyle]}>
          <View style={styles.superRow}>
            <Star size={26} color={COLORS.superlike} fill={COLORS.superlike} />
            <Text style={[styles.stampText, { color: COLORS.superlike }]}>{STRINGS.stampSuper}</Text>
          </View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: SHADOW.card, borderRadius: 28 },
  fill: { flex: 1 },
  stamp: {
    position: 'absolute',
    top: 36,
    borderWidth: 3,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  likeStamp: { left: 24, borderColor: COLORS.like, transform: [{ rotate: '-14deg' }] },
  nopeStamp: { right: 24, borderColor: COLORS.dislike, transform: [{ rotate: '14deg' }] },
  superStamp: { alignSelf: 'center', top: undefined, bottom: 150, borderColor: COLORS.superlike },
  superRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stampText: { fontSize: 30, fontWeight: '900', letterSpacing: 3 },
});
