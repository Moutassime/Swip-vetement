import { Tabs } from 'expo-router/js-tabs';
import { Flame, Heart, Sparkles } from 'lucide-react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';

const ICON_SIZE = 22;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: { backgroundColor: COLORS.surface, borderTopColor: COLORS.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: STRINGS.tabSwipe,
          tabBarIcon: ({ color }) => <Flame size={ICON_SIZE} color={color} strokeWidth={2.2} />,
        }}
      />
      <Tabs.Screen
        name="stylist"
        options={{
          title: STRINGS.tabStylist,
          tabBarIcon: ({ color }) => <Sparkles size={ICON_SIZE} color={color} strokeWidth={2.2} />,
        }}
      />
      <Tabs.Screen
        name="likes"
        options={{
          title: STRINGS.tabLikes,
          tabBarIcon: ({ color }) => <Heart size={ICON_SIZE} color={color} strokeWidth={2.2} />,
        }}
      />
    </Tabs>
  );
}
