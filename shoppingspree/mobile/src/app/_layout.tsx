import { BagelFatOne_400Regular } from '@expo-google-fonts/bagel-fat-one';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Outfit_900Black,
  useFonts,
} from '@expo-google-fonts/outfit';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { COLORS, FONTS, SCREEN } from '@/constants/theme';

const HEADER = {
  headerShown: true,
  title: '',
  headerBackButtonDisplayMode: 'minimal',
  headerStyle: { backgroundColor: COLORS.background },
  headerShadowVisible: false,
  headerTintColor: COLORS.text,
} as const;

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
    Outfit_900Black,
    BagelFatOne_400Regular,
  });
  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: SCREEN, headerTitleStyle: { fontFamily: FONTS.bold } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="product/[id]" options={HEADER} />
        <Stack.Screen name="checkout" options={{ presentation: 'modal' }} />
        <Stack.Screen name="onboarding" options={{ presentation: 'modal' }} />
        <Stack.Screen name="wardrobe-item" options={{ presentation: 'modal' }} />
        <Stack.Screen name="share/[code]" options={HEADER} />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: COLORS.background } });
