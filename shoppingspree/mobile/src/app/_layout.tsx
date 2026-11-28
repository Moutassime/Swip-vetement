import {
  SchibstedGrotesk_400Regular,
  SchibstedGrotesk_500Medium,
  SchibstedGrotesk_600SemiBold,
  SchibstedGrotesk_700Bold,
  SchibstedGrotesk_800ExtraBold,
  SchibstedGrotesk_900Black,
  useFonts,
} from '@expo-google-fonts/schibsted-grotesk';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { COLORS, FONTS, SCREEN } from '@/constants/theme';
import { useAccount } from '@/lib/social';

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
    SchibstedGrotesk_400Regular,
    SchibstedGrotesk_500Medium,
    SchibstedGrotesk_600SemiBold,
    SchibstedGrotesk_700Bold,
    SchibstedGrotesk_800ExtraBold,
    SchibstedGrotesk_900Black,
  });
  const account = useAccount();
  if (!fontsLoaded || account === undefined) return null;
  const signedIn = account !== null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: SCREEN, headerTitleStyle: { fontFamily: FONTS.bold } }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="product/[id]" options={HEADER} />
          <Stack.Screen name="checkout" options={{ presentation: 'modal' }} />
          <Stack.Screen name="onboarding" options={{ presentation: 'modal' }} />
          <Stack.Screen name="share/[code]" options={HEADER} />
          <Stack.Screen name="chat/[username]" />
          <Stack.Screen name="people/[username]" />
          <Stack.Screen name="send/[productId]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="story/[productId]" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="auth" />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: COLORS.background } });
