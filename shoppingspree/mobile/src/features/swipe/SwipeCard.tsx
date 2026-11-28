import * as Haptics from 'expo-haptics';
import { useEffect, useImperativeHandle, type Ref } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { STRINGS } from '@/constants/strings';
import { SHADOW } from '@/constants/theme';
import type { Product, SwipeAction } from '@/lib/api';

import { ProductCardContent } from './ProductCardContent';

export type SwipeCardHandle = { swipe: (action: SwipeAction) => void };

type Props = {
  product: Product;
  /** Only the top card is draggable; the one behind waits, scaled down. */
  isTop: boolean;
  onSwiped: (action: SwipeAction) => void;
  onOpen: () => void;
  /** Mirrors the top card's horizontal drag, read by the emojis behind the card. */
  dragX?: SharedValue<number>;
  ref?: Ref<SwipeCardHandle>;
};

const SWIPE_VELOCITY = 800;
const BEHIND_SCALE = 0.94;

export function SwipeCard({ product, isTop, onSwiped, onOpen, dragX, ref }: Props) {
  const { width, height } = useWindowDimensions();
  const threshold = width * 0.28;
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(isTop ? 1 : BEHIND_SCALE);

  // Same instance moves from behind to top (stable key), so it grows instead of remounting.
  useEffect(() => {
    scale.set(withSpring(isTop ? 1 : BEHIND_SCALE, { damping: 18, stiffness: 180 }));
  }, [isTop, scale]);

  useAnimatedReaction(
    () => tx.get(),
    (x) => {
      if (isTop && dragX) dragX.set(x);
    },
    [isTop, dragX],
  );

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
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: SHADOW.card, borderRadius: 28 },
  fill: { flex: 1 },
});
