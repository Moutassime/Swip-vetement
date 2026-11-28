import * as Haptics from 'expo-haptics';
import { useEffect, useImperativeHandle, type Ref } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { STRINGS } from '@/constants/strings';
import { COLORS, RADIUS } from '@/constants/theme';
import type { Product, SwipeAction } from '@/lib/api';

import { ProductCardContent } from './ProductCardContent';
import { swipeProgress, swipeZone, ZONE } from './swipeMotion';

/** Giant translucent emoji behind the card, bobbing; shows on the side the card uncovers. */
function SideEmoji({
  emoji,
  side,
  progress,
  reduceMotion,
}: {
  emoji: string;
  side: 'left' | 'right';
  progress: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const bob = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    bob.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [bob, reduceMotion]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.get() * 0.9,
    transform: [
      { translateY: interpolate(bob.get(), [0, 1], [-14, 14]) },
      { scale: interpolate(progress.get(), [0, 1], [0.7, 1]) },
    ],
  }));
  return (
    <Animated.Text
      style={[styles.emoji, side === 'left' ? styles.emojiLeft : styles.emojiRight, style]}
      pointerEvents="none">
      {emoji}
    </Animated.Text>
  );
}

type Props = {
  product: Product;
  /** Only the top card is draggable; the one behind waits, scaled down. */
  isTop: boolean;
  onSwiped: (action: SwipeAction) => void;
  onOpen: () => void;
  ref?: Ref<SwipeCardHandle>;
};

export type SwipeCardHandle = { swipe: (action: SwipeAction) => void };

const SWIPE_VELOCITY = 800;

export function SwipeCard({ product, isTop, onSwiped, onOpen, ref }: Props) {
  const { width, height } = useWindowDimensions();
  const threshold = width * 0.28;
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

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

  useImperativeHandle(ref, () => ({ swipe: flyOut }));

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

  const reduceMotion = useReducedMotion();
  const progress = useDerivedValue(() => swipeProgress(tx.get(), ty.get(), threshold));
  const likeP = useDerivedValue(() => progress.get().like);
  const nopeP = useDerivedValue(() => progress.get().nope);

  const tick = () => Haptics.selectionAsync();

  // Crossing the threshold: haptic tick.
  useAnimatedReaction(
    () => swipeZone(tx.get(), ty.get(), threshold),
    (zone, previous) => {
      if (zone === previous || zone === ZONE.none || !isTop) return;
      scheduleOnRN(tick);
    },
  );

  // The next card waits full-size underneath (no scale), so dragging reveals it as it is.
  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.get() },
      { translateY: ty.get() },
      {
        rotate: `${interpolate(tx.get(), [-width, 0, width], [-12, 0, 12])}deg`,
      },
    ],
  }));
  // Border glows in the colour of the action being dragged toward.
  const glowStyle = useAnimatedStyle(() => {
    const { like, nope, super: sup } = progress.get();
    const max = Math.max(like, nope, sup);
    const color = max === sup ? COLORS.superlike : max === like ? COLORS.like : COLORS.dislike;
    return { opacity: max, borderColor: color, shadowColor: color };
  });

  return (
    <>
      {isTop && (
        <>
          <SideEmoji emoji="🤩" side="left" progress={likeP} reduceMotion={reduceMotion} />
          <SideEmoji emoji="😭" side="right" progress={nopeP} reduceMotion={reduceMotion} />
        </>
      )}
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.card, cardStyle]}
          pointerEvents={isTop ? 'auto' : 'none'}
          accessibilityElementsHidden={!isTop}>
          <Pressable
            style={styles.fill}
            onPress={onOpen}
            accessibilityRole="button"
            accessibilityHint={STRINGS.details}
            accessibilityActions={[
              { name: 'like', label: STRINGS.like },
              { name: 'dislike', label: STRINGS.dislike },
              { name: 'superlike', label: STRINGS.superlike },
            ]}
            onAccessibilityAction={(e) => flyOut(e.nativeEvent.actionName as SwipeAction)}>
            <ProductCardContent product={product} />
          </Pressable>
          {isTop && <Animated.View style={[styles.glow, glowStyle]} pointerEvents="none" />}
        </Animated.View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.card,
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  fill: { flex: 1 },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: RADIUS.card,
    borderWidth: 3,
    shadowOpacity: 0.9,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  emoji: { position: 'absolute', top: '22%', fontSize: 190 },
  emojiLeft: { left: -40 },
  emojiRight: { right: -40 },
});
