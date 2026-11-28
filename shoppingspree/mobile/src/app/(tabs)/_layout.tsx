import { Tabs } from 'expo-router/js-tabs';
import { Heart, House, Shirt, SquarePlus, UserRound, type LucideIcon } from 'lucide-react-native';

import type { ColorValue } from 'react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS } from '@/constants/theme';
import { addPiece } from '@/features/wardrobe/Wardrobe';

const ICON_SIZE = 26;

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
        tabBarInactiveTintColor: 'rgba(255,255,255,0.55)',
        tabBarStyle: {
          backgroundColor: COLORS.tabBar,
          borderTopWidth: 1,
          borderTopColor: 'rgba(255,255,255,0.12)',
          elevation: 0,
        },
      }}>
      <Tabs.Screen name="index" options={{ title: STRINGS.tabSwipe, tabBarIcon: (p) => <TabIcon Icon={House} {...p} /> }} />
      <Tabs.Screen name="likes" options={{ title: STRINGS.tabLikes, tabBarIcon: (p) => <TabIcon Icon={Heart} {...p} /> }} />
      <Tabs.Screen
        name="add"
        options={{ title: 'Ajouter un vêtement', tabBarIcon: (p) => <TabIcon Icon={SquarePlus} fillable={false} {...p} /> }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            addPiece();
          },
        }}
      />
      <Tabs.Screen name="wardrobe" options={{ title: STRINGS.tabWardrobe, tabBarIcon: (p) => <TabIcon Icon={Shirt} {...p} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Mon style', tabBarIcon: (p) => <TabIcon Icon={UserRound} {...p} /> }} />
    </Tabs>
  );
}
