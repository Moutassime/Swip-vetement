import { router, useLocalSearchParams } from 'expo-router';
import { Search, UserPlus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS, GRADIENTS, PAGE_TITLE, RADIUS, SCREEN } from '@/constants/theme';

type Friend = { id: string; name: string; preview: string; unread?: number; online?: boolean };

const FRIENDS: Friend[] = [
  { id: 'ines', name: 'Inès', preview: "trop frais l'ensemble 🔥", unread: 2, online: true },
  { id: 'yanis', name: 'Yanis', preview: 'T’as vu les nouvelles sneakers ?', unread: 1, online: true },
  { id: 'sarah', name: 'Sarah', preview: 'Toi : je prends la taille M', online: false },
];

const AVATAR_COLORS = [COLORS.magenta, COLORS.purple, COLORS.pink];

function Avatar({ friend, index }: { friend: Friend; index: number }) {
  return (
    // Gradient ring = online / new story, grey ring = offline (maquette).
    <View style={[styles.ring, friend.online ? styles.ringOn : styles.ringOff]}>
      <View style={[styles.avatar, { backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }]}>
        <Text style={styles.avatarLetter}>{friend.name.slice(0, 1).toUpperCase()}</Text>
      </View>
    </View>
  );
}

export function FriendChats() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const [query, setQuery] = useState('');
  const friends = useMemo(
    () => FRIENDS.filter((friend) => friend.name.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
  );

  const inviteFriend = () =>
    Alert.alert('Partager tes trouvailles', 'Envoie une sélection à un ami depuis tes coups de cœur.', [
      { text: 'Plus tard', style: 'cancel' },
      { text: 'Voir mes favoris', onPress: () => router.push('/(tabs)/likes') },
    ]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Chat</Text>
          <Pressable
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
            onPress={inviteFriend}
            accessibilityRole="button"
            accessibilityLabel="Partager une sélection avec un ami">
            <UserPlus size={22} color={COLORS.text} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>

      <View style={styles.search}>
        <Search size={18} color="rgba(255,255,255,0.8)" strokeWidth={2.2} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Rechercher un ami"
          placeholderTextColor="rgba(255,255,255,0.7)"
          accessibilityLabel="Rechercher un ami"
          returnKeyType="search"
        />
      </View>

      <FlatList
        data={friends}
        keyExtractor={(friend) => friend.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => (
          <Pressable
            style={({ pressed }) => [styles.friendRow, item.unread ? styles.unreadRow : null, pressed && styles.pressed]}
            onPress={() => router.push({
              pathname: '/conversation',
              params: productId ? { friend: item.name, productId } : { friend: item.name },
            })}
            accessibilityRole="button"
            accessibilityLabel={`Conversation avec ${item.name}${item.unread ? `, ${item.unread} messages non lus` : ''}`}>
            <Avatar friend={item} index={index} />
            <View style={styles.friendCopy}>
              <Text style={styles.friendName}>{item.name}</Text>
              <Text style={styles.preview} numberOfLines={1}>{item.preview}</Text>
            </View>
            {item.unread ? (
              <View style={styles.unreadCount}><Text style={styles.unreadText}>{item.unread}</Text></View>
            ) : null}
          </Pressable>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Aucun ami ne correspond à cette recherche.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  header: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 20 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { ...PAGE_TITLE, flex: 1 },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    experimental_backgroundImage: GRADIENTS.icon,
  },
  search: {
    height: 48,
    marginHorizontal: 20,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  searchInput: { flex: 1, minWidth: 0, color: COLORS.text, fontSize: 15, fontFamily: FONTS.medium, paddingVertical: 0 },
  list: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24, gap: 6 },
  friendRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, borderRadius: 20 },
  unreadRow: { backgroundColor: 'rgba(255,255,255,0.08)' },
  ring: { width: 56, height: 56, borderRadius: 28, padding: 3 },
  ringOn: { experimental_backgroundImage: GRADIENTS.ring },
  ringOff: { backgroundColor: 'rgba(255,255,255,0.25)' },
  avatar: {
    flex: 1,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: '#2E0F66',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { color: COLORS.text, fontSize: 18, fontFamily: FONTS.bold },
  friendCopy: { flex: 1, minWidth: 0, gap: 2 },
  friendName: { color: COLORS.text, fontSize: 16, fontFamily: FONTS.bold },
  preview: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontFamily: FONTS.regular },
  unreadCount: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  unreadText: { color: COLORS.ink, fontSize: 12, fontFamily: FONTS.bold },
  empty: { color: COLORS.textMuted, textAlign: 'center', marginTop: 38, fontSize: 15, fontFamily: FONTS.regular },
  pressed: { opacity: 0.78 },
});
