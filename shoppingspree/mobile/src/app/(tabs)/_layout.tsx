import { Tabs } from 'expo-router/js-tabs';
import { Compass, Heart, Sparkles } from 'lucide-react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';

const ICON_SIZE = 21;
const ICON_STROKE = 2;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textMuted,
          tabBarStyle: { backgroundColor: COLORS.background, borderTopWidth: 0, elevation: 0 },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600', letterSpacing: 0.2 },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: STRINGS.tabSwipe,
          tabBarIcon: ({ color }) => <Compass size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
      <Tabs.Screen
        name="stylist"
        options={{
          title: STRINGS.tabStylist,
          tabBarIcon: ({ color }) => <Sparkles size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
      <Tabs.Screen
        name="likes"
        options={{
          title: STRINGS.tabLikes,
          tabBarIcon: ({ color }) => <Heart size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
    </Tabs>
  );
}
