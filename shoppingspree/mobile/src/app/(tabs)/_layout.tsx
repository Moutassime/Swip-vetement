import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeTabs } from 'expo-router/native-tabs';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <NativeTabs tintColor={COLORS.accent} backgroundColor={COLORS.surface}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{STRINGS.tabSwipe}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<NativeTabs.Trigger.VectorIcon family={Ionicons} name="flame" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="likes">
        <NativeTabs.Trigger.Label>{STRINGS.tabLikes}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<NativeTabs.Trigger.VectorIcon family={Ionicons} name="heart" />}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
