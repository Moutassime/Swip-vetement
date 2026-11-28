import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { COLORS } from '@/constants/theme';

const NATIVE_GLASS = isLiquidGlassAvailable();

/** iOS 26 liquid glass; elsewhere a light frosted fill with a hairline border. */
export function Glass({ style, ...props }: ViewProps) {
  if (NATIVE_GLASS) return <GlassView glassEffectStyle="clear" colorScheme="dark" style={style} {...props} />;
  return <View style={[styles.fallback, style]} {...props} />;
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: COLORS.glass,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
});
