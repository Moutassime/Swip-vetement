import { Stack } from 'expo-router';

import { HEADER_OPTIONS } from '@/constants/theme';

// No tab bar: the swipe screen opens Galerie and Styliste from its menu button.
export default function TabsLayout() {
  const pushed = { headerShown: true, title: '', headerBackButtonDisplayMode: 'minimal' } as const;
  return (
    <Stack screenOptions={{ headerShown: false, ...HEADER_OPTIONS }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="likes" options={pushed} />
      <Stack.Screen name="stylist" options={pushed} />
    </Stack>
  );
}
