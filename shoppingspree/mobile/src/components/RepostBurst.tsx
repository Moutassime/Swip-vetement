import { Repeat2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

import { FONTS } from '@/constants/theme';

/** "Republié" badge that pops in the middle of a photo each time `count` goes up. */
export function RepostBurst({ count }: { count: number }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!count) return;
    anim.setValue(0);
    Animated.sequence([
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 5 }),
      Animated.delay(500),
      Animated.timing(anim, { toValue: 2, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [count, anim]);
  const style = {
    opacity: anim.interpolate({ inputRange: [0, 0.3, 1, 2], outputRange: [0, 1, 1, 0] }),
    transform: [{ scale: anim.interpolate({ inputRange: [0, 1, 2], outputRange: [0.6, 1, 1.1] }) }],
  };
  return (
    <Animated.View pointerEvents="none" style={[styles.burst, style]}>
      <Repeat2 size={34} color="#FFFFFF" strokeWidth={2.4} />
      <Text style={styles.text}>Republié</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  burst: {
    position: 'absolute',
    alignSelf: 'center',
    top: '40%',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  text: { color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 14 },
});
