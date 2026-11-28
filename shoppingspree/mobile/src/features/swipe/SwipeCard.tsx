import * as Haptics from 'expo-haptics';
import { useImperativeHandle, type Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions } from 'react-native';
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
import { COLORS } from '@/constants/theme';
import type { Product, SwipeAction } from '@/lib/api';

import { ProductCardContent } from './ProductCardContent';

export type SwipeCardHandle = { swipe: (action: SwipeAction) => void };

type Props = {
  product: Product;
  onSwiped: (action: SwipeAction) => void;
  ref?: Ref<SwipeCardHandle>;
};

const SWIPE_VELOCITY = 800;

export function SwipeCard({ product, onSwiped, ref }: Props) {
  const { width } = useWindowDimensions();
  const threshold = width * 0.28;
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  const finish = (action: SwipeAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSwiped(action);
  };

  const flyOut = (direction: 1 | -1) => {
    'worklet';
    tx.set(
      withTiming(direction * width * 1.5, { duration: 220 }, (done) => {
        if (done) scheduleOnRN(finish, direction === 1 ? 'like' : 'dislike');
      }),
    );
  };

  useImperativeHandle(ref, () => ({ swipe: (action) => flyOut(action === 'like' ? 1 : -1) }));

  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      tx.set(e.translationX);
      ty.set(e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(e.translationX) > threshold || Math.abs(e.velocityX) > SWIPE_VELOCITY) {
        flyOut(e.translationX > 0 ? 1 : -1);
      } else {
        tx.set(withSpring(0));
        ty.set(withSpring(0));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.get() },
      { translateY: ty.get() },
      { rotate: `${interpolate(tx.get(), [-width, 0, width], [-14, 0, 14])}deg` },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.get(), [0, threshold], [0, 1], Extrapolation.CLAMP),
  }));
  const nopeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.get(), [-threshold, 0], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, cardStyle]}>
        <ProductCardContent product={product} />
        <Animated.View style={[styles.stamp, styles.likeStamp, likeStyle]}>
          <Text style={[styles.stampText, { color: COLORS.like }]}>{STRINGS.stampLike}</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.nopeStamp, nopeStyle]}>
          <Text style={[styles.stampText, { color: COLORS.dislike }]}>{STRINGS.stampNope}</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stamp: {
    position: 'absolute',
    top: 28,
    borderWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  likeStamp: { left: 24, borderColor: COLORS.like, transform: [{ rotate: '-15deg' }] },
  nopeStamp: { right: 24, borderColor: COLORS.dislike, transform: [{ rotate: '15deg' }] },
  stampText: { fontSize: 34, fontWeight: '900', letterSpacing: 2 },
});
