import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { COLORS, GLASS_BUTTON } from '@/constants/theme';

/** Glass back arrow; falls back to the swipe screen when there is no history. */
export function BackButton() {
  return (
    <Pressable
      style={({ pressed }) => [GLASS_BUTTON, pressed && { opacity: 0.78 }]}
      onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
      accessibilityRole="button"
      accessibilityLabel="Retour">
      <ChevronLeft size={24} color={COLORS.text} strokeWidth={2.4} />
    </Pressable>
  );
}
