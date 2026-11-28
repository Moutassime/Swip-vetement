import * as Haptics from 'expo-haptics';
import { Heart, Sparkles, Star, X, type LucideIcon } from 'lucide-react-native';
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

const FEEDBACK: Record<
  Kind,
  { color: string; badge: string; tint: string; icon: LucideIcon; iconColor: string; label: string; tilt: number }
> = {
  like: {
    color: COLORS.like,
    badge: 'linear-gradient(135deg, #5CF5AE 0%, #2BE38B 45%, #0FB574 100%)',
    tint: 'linear-gradient(90deg, rgba(43,227,139,0.05) 0%, rgba(43,227,139,0.5) 100%)',
    icon: Heart,
    iconColor: '#FFFFFF',
    label: STRINGS.stampLike,
    tilt: -10,
  },
  nope: {
    color: COLORS.dislike,
    badge: 'linear-gradient(135deg, #FF7A9C 0%, #FF3D6E 45%, #E1306C 100%)',
    tint: 'linear-gradient(270deg, rgba(255,61,110,0.05) 0%, rgba(255,61,110,0.55) 100%)',
    icon: X,
    iconColor: '#FFFFFF',
    label: STRINGS.stampNope,
    tilt: 10,
  },
  super: {
    color: COLORS.accent,
    badge: 'linear-gradient(135deg, #FFE98A 0%, #FFD23F 50%, #FFB020 100%)',
    tint: 'linear-gradient(0deg, rgba(255,210,63,0.6) 0%, rgba(255,210,63,0.05) 100%)',
    icon: Star,
    iconColor: COLORS.ink,
    label: STRINGS.stampSuper,
    tilt: 0,
  },
};

// Sparkles burst outward when the drag commits (angle in degrees, distance in px).
const BURST = [
  { angle: -150, dist: 86, size: 20 },
  { angle: -35, dist: 92, size: 24 },
  { angle: 20, dist: 80, size: 16 },
  { angle: 160, dist: 78, size: 18 },
];

type FeedbackProps = {
  kind: Kind;
  progress: SharedValue<number>;
  /** 1 right after the drag crosses the threshold, springs back to 0. */
  pop: SharedValue<number>;
  /** 0 → 1 once per crossing: drives the halo ring and sparkle burst. */
  burst: SharedValue<number>;
  reduceMotion: boolean;
};

/** Colored tint + glowing edge + big badge for one swipe direction. */
function ActionFeedback({ kind, progress, pop, burst, reduceMotion }: FeedbackProps) {
  const f = FEEDBACK[kind];
  const Icon = f.icon;
  // Plain numbers only inside worklets (f holds a component function).
  const tilt = f.tilt;
  const startTilt = tilt * -3 || -20;

  const tintStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const edgeStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const badgeStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (reduceMotion) return { opacity: p };
    return {
      opacity: interpolate(p, [0, 0.25, 1], [0, 1, 1]),
      transform: [
        { translateY: interpolate(p, [0, 1], [30, 0]) },
        { rotate: `${tilt + interpolate(p, [0, 1], [startTilt, 0])}deg` },
        { scale: interpolate(p, [0, 1], [0.35, 1]) * (1 + 0.22 * pop.get()) },
      ],
    };
  });
  const haloStyle = useAnimatedStyle(() => {
    const b = burst.get();
    const armed = progress.get() >= 1 && !reduceMotion;
    return { opacity: armed ? (1 - b) * 0.9 : 0, transform: [{ scale: 1 + b * 0.9 }] };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.tint, { experimental_backgroundImage: f.tint }, tintStyle]} />
      <Animated.View style={[styles.edge, { borderColor: f.color, shadowColor: f.color }, edgeStyle]} />
      <Animated.View style={[styles.badgeWrap, badgeStyle]}>
        <View>
          <Animated.View style={[styles.halo, { borderColor: f.color }, haloStyle]} />
          <View style={[styles.badge, { experimental_backgroundImage: f.badge, shadowColor: f.color }]}>
            <Icon size={56} color={f.iconColor} fill={kind === 'nope' ? 'none' : f.iconColor} strokeWidth={kind === 'nope' ? 3.4 : 2} />
          </View>
          {kind !== 'nope' &&
            BURST.map((s) => (
              <BurstSparkle key={s.angle} {...s} color={kind === 'super' ? COLORS.accent : '#FFFFFF'} progress={progress} burst={burst} reduceMotion={reduceMotion} />
            ))}
        </View>
        <View style={[styles.labelPill, { backgroundColor: f.color }]}>
          <Text style={[styles.label, { color: kind === 'super' ? COLORS.ink : '#FFFFFF' }]}>{f.label}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

function BurstSparkle({
  angle,
  dist,
  size,
  color,
  progress,
  burst,
  reduceMotion,
}: (typeof BURST)[number] & { color: string; progress: SharedValue<number>; burst: SharedValue<number>; reduceMotion: boolean }) {
  const rad = (angle * Math.PI) / 180;
  const style = useAnimatedStyle(() => {
    const b = burst.get();
    const armed = progress.get() >= 1 && !reduceMotion;
    return {
      opacity: armed ? interpolate(b, [0, 0.2, 1], [0, 1, 0]) : 0,
      transform: [
        { translateX: Math.cos(rad) * dist * b },
        { translateY: Math.sin(rad) * dist * b },
        { scale: interpolate(b, [0, 0.4, 1], [0.3, 1.2, 0.6]) },
        { rotate: `${b * 90}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.sparkle, { marginLeft: -size / 2, marginTop: -size / 2 }, style]}>
      <Sparkles size={size} color={color} fill={color} strokeWidth={1.5} />
    </Animated.View>
  );
}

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

    const reduceMotion = useReducedMotion();
  const progress = useDerivedValue(() => swipeProgress(tx.get(), ty.get(), threshold));
  const likeP = useDerivedValue(() => progress.get().like);
  const nopeP = useDerivedValue(() => progress.get().nope);
  const superP = useDerivedValue(() => progress.get().super);
  const pop = useSharedValue(0);
  const burst = useSharedValue(1);

  const tick = () => Haptics.selectionAsync();

  // Crossing the threshold: badge pops, halo + sparkles burst, haptic tick.
  useAnimatedReaction(
    () => swipeZone(tx.get(), ty.get(), threshold),
    (zone, previous) => {
      if (zone === previous || zone === ZONE.none || !isTop) return;
      scheduleOnRN(tick);
      if (reduceMotion) return;
      pop.set(withSequence(withTiming(1, { duration: 110 }), withSpring(0, { damping: 7, stiffness: 260 })));
      burst.set(0);
      burst.set(withTiming(1, { duration: 520 }));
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
          accessibilityHint={STRINGS.details}>
          <ProductCardContent product={product} />
        </Pressable>
        {isTop && (
          <>
            <ActionFeedback kind="like" progress={likeP} pop={pop} burst={burst} reduceMotion={reduceMotion} />
            <ActionFeedback kind="nope" progress={nopeP} pop={pop} burst={burst} reduceMotion={reduceMotion} />
            <ActionFeedback kind="super" progress={superP} pop={pop} burst={burst} reduceMotion={reduceMotion} />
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
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  fill: { flex: 1 },
  tint: { ...StyleSheet.absoluteFill, borderRadius: RADIUS.card },
  edge: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS.card,
    borderWidth: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 18,
  },
  badgeWrap: { position: 'absolute', top: '22%', alignSelf: 'center', alignItems: 'center', gap: 14 },
  badge: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.9)',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.7,
    shadowRadius: 24,
    elevation: 12,
  },
  halo: { position: 'absolute', width: 112, height: 112, borderRadius: 56, borderWidth: 4 },
  sparkle: { position: 'absolute', left: '50%', top: '50%' },
  labelPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  label: {
    fontFamily: FONTS.display,
    fontSize: 22,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.18)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
});
