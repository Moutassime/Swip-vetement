import * as Haptics from 'expo-haptics';
import { Heart, Star, X, type LucideIcon } from 'lucide-react-native';
import { useEffect, useImperativeHandle, type Ref } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { STRINGS } from '@/constants/strings';
import { COLORS, FONTS, RADIUS } from '@/constants/theme';
import type { Product, SwipeAction } from '@/lib/api';

import { ProductCardContent } from './ProductCardContent';
import { swipeProgress, swipeZone, ZONE } from './swipeMotion';

type Kind = 'like' | 'nope' | 'super';

const FEEDBACK: Record<Kind, { icon: LucideIcon; color: string; fill: boolean; label: string }> = {
  like: { icon: Heart, color: COLORS.like, fill: true, label: STRINGS.like },
  nope: { icon: X, color: COLORS.dislike, fill: false, label: STRINGS.dislike },
  super: { icon: Star, color: COLORS.superlike, fill: true, label: STRINGS.superlike },
};

/** Black pill naming the action: fades and grows with the drag. */
function ActionFeedback({
  kind,
  progress,
  pop,
  reduceMotion,
}: {
  kind: Kind;
  progress: SharedValue<number>;
  /** 1 right after the drag crosses the threshold, springs back to 0. */
  pop: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const { icon: Icon, color, fill, label } = FEEDBACK[kind];
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    if (reduceMotion) return { opacity: p };
    return {
      opacity: p,
      transform: [{ scale: interpolate(p, [0, 1], [0.6, 1]) * (1 + 0.12 * pop.get()) }],
    };
  });
  return (
    <Animated.View style={[styles.feedback, style]} pointerEvents="none">
      <View style={styles.bubble}>
        <Icon size={32} color={color} fill={fill ? color : 'none'} strokeWidth={fill ? 2 : 3} />
        <Text style={styles.bubbleText}>{label}</Text>
      </View>
    </Animated.View>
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
  const superP = useDerivedValue(() => progress.get().super);
  const pop = useSharedValue(0);

  const tick = () => Haptics.selectionAsync();

  // Crossing the threshold: bubble pops, haptic tick.
  useAnimatedReaction(
    () => swipeZone(tx.get(), ty.get(), threshold),
    (zone, previous) => {
      if (zone === previous || zone === ZONE.none || !isTop) return;
      scheduleOnRN(tick);
      if (reduceMotion) return;
      pop.set(withSequence(withTiming(1, { duration: 100 }), withSpring(0, { damping: 12, stiffness: 240 })));
    },
  );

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
          accessibilityHint={STRINGS.details}
          accessibilityActions={[
            { name: 'like', label: STRINGS.like },
            { name: 'dislike', label: STRINGS.dislike },
            { name: 'superlike', label: STRINGS.superlike },
          ]}
          onAccessibilityAction={(e) => flyOut(e.nativeEvent.actionName as SwipeAction)}>
          <ProductCardContent product={product} />
        </Pressable>
        {isTop && (
          <>
            <ActionFeedback kind="like" progress={likeP} pop={pop} reduceMotion={reduceMotion} />
            <ActionFeedback kind="nope" progress={nopeP} pop={pop} reduceMotion={reduceMotion} />
            <ActionFeedback kind="super" progress={superP} pop={pop} reduceMotion={reduceMotion} />
          </>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.card,
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 8,
  },
  fill: { flex: 1 },
  feedback: { position: 'absolute', top: '30%', alignSelf: 'center' },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 72,
    paddingLeft: 20,
    paddingRight: 26,
    borderRadius: 36,
    backgroundColor: COLORS.background,
  },
  bubbleText: { fontFamily: FONTS.extrabold, fontSize: 24, letterSpacing: -0.4, color: COLORS.text },
});
