import { Tabs } from 'expo-router/js-tabs';
import { BarChart3, Compass, Heart, MessageCircle, Shirt, UserRound } from 'lucide-react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS, FONTS } from '@/constants/theme';

const ICON_SIZE = 21;
const ICON_STROKE = 2.2;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.6)',
        tabBarStyle: {
          backgroundColor: COLORS.tabBar,
          borderTopWidth: 1,
          borderTopColor: 'rgba(255,255,255,0.12)',
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 11, fontFamily: FONTS.semibold, letterSpacing: 0.2 },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: STRINGS.tabSwipe,
          tabBarIcon: ({ color }) => <Compass size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: STRINGS.tabChat,
          tabBarIcon: ({ color }) => <MessageCircle size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
      <Tabs.Screen
        name="likes"
        options={{
          title: STRINGS.tabLikes,
          tabBarIcon: ({ color }) => <Heart size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{
          title: STRINGS.tabWardrobe,
          tabBarIcon: ({ color }) => <Shirt size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
      <Tabs.Screen
        name="business"
        options={{
          title: STRINGS.tabBusiness,
          tabBarIcon: ({ color }) => <BarChart3 size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Mon style',
          tabBarIcon: ({ color }) => <UserRound size={ICON_SIZE} color={color} strokeWidth={ICON_STROKE} />,
        }}
      />
    </Tabs>
  );
}
