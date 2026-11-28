import { Tabs } from 'expo-router/js-tabs';
import { Heart, House, MessageCircle, ShoppingBag, Store, UserRound, type LucideIcon } from 'lucide-react-native';

import type { ColorValue } from 'react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';

const ICON_SIZE = 26;

export const unstable_settings = { initialRouteName: 'shop' };

type IconProps = { color: ColorValue; focused: boolean };

/** Instagram-like: icons only, filled when active. */
function TabIcon({ Icon, color, focused, fillable = true }: IconProps & { Icon: LucideIcon; fillable?: boolean }) {
  const c = typeof color === 'string' ? color : COLORS.text;
  return <Icon size={ICON_SIZE} color={c} strokeWidth={focused ? 2.4 : 2} fill={fillable && focused ? c : 'none'} />;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: COLORS.text,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.tabBar,
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          elevation: 0,
        },
      }}>
      <Tabs.Screen name="shop" options={{ title: STRINGS.tabShop, tabBarIcon: (p) => <TabIcon Icon={Store} fillable={false} {...p} /> }} />
      <Tabs.Screen name="index" options={{ title: STRINGS.tabSwipe, tabBarIcon: (p) => <TabIcon Icon={House} {...p} /> }} />
      <Tabs.Screen name="likes" options={{ title: STRINGS.tabLikes, tabBarIcon: (p) => <TabIcon Icon={Heart} {...p} /> }} />
      <Tabs.Screen name="cart" options={{ title: STRINGS.tabCart, tabBarIcon: (p) => <TabIcon Icon={ShoppingBag} fillable={false} {...p} /> }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: (p) => <TabIcon Icon={MessageCircle} {...p} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: (p) => <TabIcon Icon={UserRound} {...p} /> }} />
    </Tabs>
  );
}
