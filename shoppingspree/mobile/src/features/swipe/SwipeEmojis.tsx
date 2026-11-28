import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { COLORS } from '@/constants/theme';

const STAR = 'M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0Z';
const DROP = 'M10 0C10 0 0 12 0 18a10 10 0 0 0 20 0C20 12 10 0 10 0Z';
const FADE_DISTANCE = 120;
const BOB = 18;
const TEAR_FALL = 150;

function Star({ size, color, style }: { size: number; color: string; style: object }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={[styles.abs, style]}>
      <Path d={STAR} fill={color} />
    </Svg>
  );
}

/** Giant translucent emojis behind the card: 🤩 on a like (left), crying 😭 on a dislike (right). */
export function SwipeEmojis({ dragX }: { dragX: SharedValue<number> }) {
  const bob = useSharedValue(0);
  const tear = useSharedValue(0);

  useEffect(() => {
    bob.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true));
    tear.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.in(Easing.quad) }), -1, false));
  }, [bob, tear]);

  const yesStyle = useAnimatedStyle(() => {
    const p = interpolate(dragX.get(), [0, FADE_DISTANCE], [0, 1], Extrapolation.CLAMP);
    return { opacity: p, transform: [{ translateY: (bob.get() * 2 - 1) * BOB }, { scale: 0.6 + 0.4 * p }] };
  });
  const noStyle = useAnimatedStyle(() => {
    const p = interpolate(-dragX.get(), [0, FADE_DISTANCE], [0, 1], Extrapolation.CLAMP);
    return { opacity: p, transform: [{ translateY: (1 - bob.get() * 2) * BOB }, { scale: 0.6 + 0.4 * p }] };
  });
  const tear1 = useAnimatedStyle(() => ({
    opacity: 1 - tear.get(),
    transform: [{ translateY: tear.get() * TEAR_FALL }],
  }));
  const tear2 = useAnimatedStyle(() => {
    const t = (tear.get() + 0.5) % 1;
    return { opacity: 1 - t, transform: [{ translateY: t * TEAR_FALL }] };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Animated.View style={[styles.box, styles.left, yesStyle]}>
        <Animated.Text style={styles.emoji}>🤩</Animated.Text>
        <Star size={46} color={COLORS.yellow} style={{ left: -6, top: 6 }} />
        <Star size={30} color="#FFFFFF" style={{ right: 8, top: -10 }} />
        <Star size={52} color={COLORS.yellow} style={{ right: -10, bottom: 20 }} />
      </Animated.View>
      <Animated.View style={[styles.box, styles.right, noStyle]}>
        <Animated.Text style={styles.emoji}>😭</Animated.Text>
        {[tear1, tear2].map((tearStyle, i) => (
          <Animated.View key={i} style={[styles.abs, { left: i === 0 ? 112 : 258, top: 200 }, tearStyle]}>
            <Svg width={30} height={42} viewBox="0 0 20 28">
              <Path d={DROP} fill="rgba(120,200,255,0.75)" />
            </Svg>
          </Animated.View>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  box: { position: 'absolute', top: '12%', width: 400, height: 400, alignItems: 'center', justifyContent: 'center' },
  left: { left: -60 },
  right: { right: -60 },
  emoji: {
    fontSize: 300,
    lineHeight: 360,
    opacity: 0.62,
    textShadowColor: 'rgba(255,255,255,0.45)',
    textShadowRadius: 18,
  },
});
