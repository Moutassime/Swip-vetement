import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <NativeTabs tintColor={COLORS.accent} backgroundColor={COLORS.card}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{STRINGS.tabSwipe}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          {...Platform.select({
            ios: { sf: 'flame.fill' as const },
            default: { src: require('@/assets/images/tabIcons/home.png') },
          })}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="likes">
        <NativeTabs.Trigger.Label>{STRINGS.tabLikes}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          {...Platform.select({
            ios: { sf: 'heart.fill' as const },
            default: { src: require('@/assets/images/tabIcons/explore.png') },
          })}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
